import Journey from "../models/Journey.js";
import JourneyEnrollment from "../models/JourneyEnrollment.js";
import User from "../models/User.js";
import Cart from "../models/Cart.js";
import { sendEmail } from "./emailService.js";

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
    const delayMs =
      firstStep.type === "wait" ? (firstStep.delayMinutes || 0) * 60 * 1000 : 0;

    await JourneyEnrollment.create({
      journey: journey._id,
      user: userId,
      triggerEvent: eventType,
      currentStepIndex: firstStep.type === "wait" ? 1 : 0,
      nextRunAt: new Date(Date.now() + delayMs),
      status: "active",
      metadata,
    });

    await Journey.findByIdAndUpdate(journey._id, {
      $inc: { enrolledCount: 1 },
    });

    console.log(`[Journey] Enrolled user ${userId} into "${journey.name}"`);
  }
};

// Runs every 60 seconds to execute due steps
export const processDueEnrollments = async () => {
  const now = new Date();
  const dueList = await JourneyEnrollment.find({
    status: "active",
    nextRunAt: { $lte: now },
  }).populate("journey user");

  for (const enrollment of dueList) {
    try {
      const { journey, user } = enrollment;
      if (!journey || !user || !journey.isActive) {
        enrollment.status = "completed";
        await enrollment.save();
        continue;
      }

      const step = journey.steps[enrollment.currentStepIndex];
      if (!step) {
        enrollment.status = "completed";
        await enrollment.save();
        continue;
      }

      // Exit cart-triggered journeys if the customer's cart is now empty
      if (["added_to_cart", "cart_abandoned"].includes(journey.triggerEvent)) {
        const cart = await Cart.findOne({ user: user._id });
        const isEmpty = !cart || !cart.items || cart.items.length === 0;

        if (isEmpty) {
          console.log(
            `[Journey] Cart is empty for ${user.email}, exiting "${journey.name}"`
          );
          enrollment.status = "completed";
          await enrollment.save();

          // Optional: uncomment to automatically enroll them in another journey event
          // await enrollUserInJourneys(user._id, "cart_emptied", { fromJourney: journey.name });
          continue;
        }
      }

      if (step.type === "send_email") {
        const personalizedBody = (step.body || "").replace(
          /\{\{name\}\}/g,
          user.name || "there"
        );
        await sendEmail({
          to: user.email,
          subject: step.subject || journey.name,
          html: `<p>${personalizedBody.replace(/\n/g, "<br/>")}</p>`,
        });
        console.log(
          `[Journey] Sent "${step.subject}" to ${user.email} (${journey.name})`
        );

        enrollment.currentStepIndex += 1;
        enrollment.nextRunAt = new Date(); // move to next step immediately
      } else if (step.type === "wait") {
        const delayMs = (step.delayMinutes || 0) * 60 * 1000;
        enrollment.currentStepIndex += 1;
        enrollment.nextRunAt = new Date(Date.now() + delayMs);
      }

      if (enrollment.currentStepIndex >= journey.steps.length) {
        enrollment.status = "completed";
      }

      await enrollment.save();
    } catch (err) {
      console.error("[Journey] Enrollment error:", err.message);
      enrollment.status = "failed";
      await enrollment.save();
    }
  }
};

export const startJourneyScheduler = () => {
  console.log("[Journey] Scheduler started (runs every 60s)");
  setInterval(() => {
    processDueEnrollments().catch((err) =>
      console.error("[Journey] Scheduler tick error:", err.message)
    );
  }, 60 * 1000);
};