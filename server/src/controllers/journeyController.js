import Journey from "../models/Journey.js";

// GET /api/journeys  (Admin)
export const getJourneys = async (req, res, next) => {
  console.log("1. Hit getJourneys, user:", req.user?.email, req.user?.role);
  try {
    const journeys = await Journey.find().sort({ createdAt: -1 });
    console.log("2. Found journeys:", journeys.length);
    res.json(journeys);
  } catch (err) {
    console.error("getJourneys error:", err);
    next(err);
  }
};

// GET /api/journeys/:id  (Admin)
export const getJourneyById = async (req, res, next) => {
  try {
    const journey = await Journey.findById(req.params.id);
    if (!journey) {
      res.status(404);
      throw new Error("Journey not found");
    }
    res.json(journey);
  } catch (err) {
    next(err);
  }
};

// POST /api/journeys  (Admin)
export const createJourney = async (req, res, next) => {
  console.log("1. Hit createJourney, body:", req.body);
  try {
    const { name, triggerEvent, isActive, steps } = req.body;

    if (!name || !triggerEvent) {
      res.status(400);
      throw new Error("Journey name and trigger event are required");
    }

    if (!Array.isArray(steps) || steps.length === 0) {
      res.status(400);
      throw new Error("Add at least one step (Wait or Send Email)");
    }

    const journey = await Journey.create({
      name: name.trim(),
      triggerEvent,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      steps,
    });

    console.log("2. Created journey:", journey._id);
    res.status(201).json(journey);
  } catch (err) {
    console.error("createJourney error:", err);
    next(err);
  }
};

// PUT /api/journeys/:id  (Admin)
export const updateJourney = async (req, res, next) => {
  try {
    const journey = await Journey.findById(req.params.id);
    if (!journey) {
      res.status(404);
      throw new Error("Journey not found");
    }

    const { name, triggerEvent, isActive, steps } = req.body;

    if (name !== undefined) journey.name = name.trim();
    if (triggerEvent !== undefined) journey.triggerEvent = triggerEvent;
    if (isActive !== undefined) journey.isActive = Boolean(isActive);
    if (Array.isArray(steps)) journey.steps = steps;

    await journey.save();
    res.json(journey);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/journeys/:id/toggle  (Admin - quick pause/resume)
export const toggleJourney = async (req, res, next) => {
  try {
    const journey = await Journey.findById(req.params.id);
    if (!journey) {
      res.status(404);
      throw new Error("Journey not found");
    }

    journey.isActive = !journey.isActive;
    await journey.save();
    res.json(journey);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/journeys/:id  (Admin)
export const deleteJourney = async (req, res, next) => {
  try {
    const journey = await Journey.findByIdAndDelete(req.params.id);
    if (!journey) {
      res.status(404);
      throw new Error("Journey not found");
    }
    res.json({ message: "Journey deleted successfully" });
  } catch (err) {
    next(err);
  }
};