import Event from "../models/Event.js";
import { enrollUserInJourneys } from "./journeyEngine.js";

export const trackEvent = async ({ userId, eventType, metadata = {} }) => {
  try {
    if (!userId || !eventType) return null;
    const event = await Event.create({
      user: userId,
      eventType,
      metadata,
    });

    console.log("[Event Tracked]", {
      eventType,
      userId: userId.toString(),
      metadata,
      eventId: event._id.toString(),
    });

    // Enroll the user into any active journeys matching this event
    enrollUserInJourneys(userId, eventType, metadata).catch((err) =>
      console.error("[Journey] Enroll error:", err.message),
    );

    return event;
  } catch (err) {
    console.error(`[Event Tracking Error] ${eventType}:`, err.message);
    return null;
  }
};
