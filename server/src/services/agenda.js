import "dotenv/config";
import { Agenda } from "agenda";

const agenda = new Agenda({
  db: { address: process.env.MONGO_URI, collection: "agendaJobs" },
  processEvery: "5 seconds", // fast polling so demo seconds mode feels instant
});

export const startAgenda = async () => {
  await agenda.start();
  console.log("[Agenda] Job scheduler started");
};

export const getDelayDate = (amount = 0, unit = "minutes") => {
  const msMap = {
    seconds: 1000,
    minutes: 60 * 1000,
    hours: 60 * 60 * 1000,
    days: 24 * 60 * 60 * 1000,
  };
  const ms = (Number(amount) || 0) * (msMap[unit] || msMap.minutes);
  return new Date(Date.now() + ms);
};

export default agenda;