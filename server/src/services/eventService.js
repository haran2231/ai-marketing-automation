import Event from "../models/Event.js";

export const trackEvent = async ({ userId, eventType, metadata = {} }) => {
  try {
    if (!userId || !eventType) return null;
    const event = await Event.create({
      user: userId,
      eventType,
      metadata,
    });
    return event;
  } catch (err) {
    console.error(`[Event Tracking Error] ${eventType}:`, err.message);
    return null;
  }
};