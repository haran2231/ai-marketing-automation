import Event from "../models/Event.js";
import { trackEvent } from "../services/eventService.js";

// POST /api/events  (Customer logs frontend events like product_viewed)
export const logEvent = async (req, res, next) => {
  try {
    const { eventType, metadata = {} } = req.body;
    if (!eventType) {
      res.status(400);
      throw new Error("eventType is required");
    }

    const event = await trackEvent({
      userId: req.user._id,
      eventType,
      metadata,
    });

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

// GET /api/events/my  (Customer sees their own recent activity)
export const getMyEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(events);
  } catch (err) {
    next(err);
  }
};

// GET /api/events?eventType=added_to_cart&ageGroup=3-5%20yrs  (Admin only)
export const getAllEvents = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.eventType) filter.eventType = req.query.eventType;
    if (req.query.userId) filter.user = req.query.userId;
    if (req.query.ageGroup) filter["metadata.ageGroup"] = req.query.ageGroup;
    if (req.query.category) filter["metadata.category"] = req.query.category;

    const limit = Math.min(Number(req.query.limit) || 100, 500);

    const events = await Event.find(filter)
      .populate("user", "name email mobile")
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({ count: events.length, events });
  } catch (err) {
    next(err);
  }
};