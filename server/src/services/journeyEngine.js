import Journey from "../models/Journey.js";
import JourneyEnrollment from "../models/JourneyEnrollment.js";
import User from "../models/User.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { sendEmail } from "./emailService.js";
import agenda, { getDelayDate, startAgenda } from "./agenda.js";
import { buildJourneyEmailHtml } from "./emailTemplateService.js";
import Order from "../models/Order.js";

const JOB_NAME = "execute-journey-step";

// Helper to safely compute delay from either new (delayValue + delayUnit) or old (delayMinutes) fields
const getStepRunDate = (step) => {
  if (!step || step.type !== "wait") return new Date();
  const amount = step.delayValue ?? step.delayMinutes ?? 0;
  const unit = step.delayUnit || "minutes";
  return getDelayDate(amount, unit);
};

// Executes a single step for one enrollment (called by Agenda)
export const executeEnrollmentStep = async (enrollmentId) => {
  const enrollment = await JourneyEnrollment.findById(enrollmentId).populate(
    "journey user"
  );
  if (!enrollment || enrollment.status !== "active") return;

  try {
    const { journey, user } = enrollment;
    if (!journey || !user || !journey.isActive) {
      enrollment.status = "completed";
      await enrollment.save();
      return;
    }

    const step = journey.steps[enrollment.currentStepIndex];
    if (!step) {
      enrollment.status = "completed";
      await enrollment.save();
      return;
    }

    // Exit cart-triggered journeys if the customer's cart is now empty
    if (["added_to_cart", "cart_abandoned"].includes(journey.triggerEvent)) {
      const cart = await Cart.findOne({ user: user._id });
      const isEmpty = !cart || !cart.items || cart.items.length === 0;

      if (isEmpty) {
        console.log(
          `[Agenda] Cart is empty for ${user.email}, exiting "${journey.name}"`
        );
        enrollment.status = "completed";
        await enrollment.save();
        return;
      }
    }

    // T-12: Check if customer placed an order AFTER enrolling in this journey
    if (["added_to_cart", "cart_abandoned"].includes(journey.triggerEvent)) {
      const recentOrder = await Order.findOne({
        user: user._id,
        createdAt: { $gte: enrollment.createdAt },
      }).select("_id");

      if (recentOrder) {
        console.log(
          `[Agenda] Order ${recentOrder._id} placed during wait for ${user.email}, skipping "${journey.name}"`
        );
        enrollment.status = "completed";
        await enrollment.save();
        return;
      }
    }

    let nextRunAt = new Date();

    if (step.type === "send_email") {
      let products = [];

      if (["added_to_cart", "cart_abandoned"].includes(journey.triggerEvent)) {
        const cart = await Cart.findOne({ user: user._id }).populate(
          "items.product",
          "name price imageUrl"
        );
        products = (cart?.items || [])
          .map((item) => item.product)
          .filter(Boolean);
      } else if (enrollment.metadata?.productId) {
        const p = await Product.findById(enrollment.metadata.productId).select(
          "name price imageUrl"
        );
        if (p) products = [p];
      }

      const html = await buildJourneyEmailHtml({
        userName: user.name || "there",
        subject: step.subject || journey.name,
        body: step.body || "",
        products,
      });

      await sendEmail({
        to: user.email,
        subject: step.subject || journey.name,
        html,
      });
      console.log(
        `[Agenda] Sent MJML "${step.subject}" to ${user.email} (${journey.name}) with ${products.length} product(s)`
      );

      enrollment.currentStepIndex += 1;
      nextRunAt = new Date();
    } else if (step.type === "wait") {
      nextRunAt = getStepRunDate(step);
      enrollment.currentStepIndex += 1;
      console.log(
        `[Agenda] Waiting until ${nextRunAt.toISOString()} for ${user.email} (${journey.name})`
      );
    }

    if (enrollment.currentStepIndex >= journey.steps.length) {
      enrollment.status = "completed";
      await enrollment.save();
      return;
    }

    enrollment.nextRunAt = nextRunAt;
    await enrollment.save();

    // Schedule the next step in Agenda
    await agenda.schedule(nextRunAt, JOB_NAME, {
      enrollmentId: enrollment._id.toString(),
    });
  } catch (err) {
    console.error("[Agenda] Enrollment error:", err.message);
    enrollment.status = "failed";
    await enrollment.save();
  }
};

// Register the Agenda job handler
agenda.define(JOB_NAME, async (job) => {
  const { enrollmentId } = job.attrs.data || {};
  if (!enrollmentId) return;
  await executeEnrollmentStep(enrollmentId);
});

// Call this whenever an event is tracked
export const enrollUserInJourneys = async (userId, eventType, metadata = {}) => {
  if (!userId || !eventType) return;

  const journeys = await Journey.find({
    triggerEvent: eventType,
    isActive: true,
  });

  for (const journey of journeys) {
    if (!journey.steps || journey.steps.length === 0) continue;

    // Avoid duplicate active enrollment for the same user + journey
    const existing = await JourneyEnrollment.findOne({
      journey: journey._id,
      user: userId,
      status: "active",
    });
    if (existing) continue;

    const firstStep = journey.steps[0];
    const runAt = getStepRunDate(firstStep);

    const enrollment = await JourneyEnrollment.create({
      journey: journey._id,
      user: userId,
      triggerEvent: eventType,
      currentStepIndex: firstStep.type === "wait" ? 1 : 0,
      nextRunAt: runAt,
      status: "active",
      metadata,
    });

    await Journey.findByIdAndUpdate(journey._id, {
      $inc: { enrolledCount: 1 },
    });

    // Trigger schedules a delayed Agenda job (persisted in MongoDB)
    await agenda.schedule(runAt, JOB_NAME, {
      enrollmentId: enrollment._id.toString(),
    });

    console.log(
      `[Agenda] Enrolled user ${userId} into "${journey.name}" (runs at ${runAt.toISOString()})`
    );
  }
};

// Start Agenda (replaces the old 60s setInterval loop)
export const startJourneyScheduler = async () => {
  await startAgenda();
};