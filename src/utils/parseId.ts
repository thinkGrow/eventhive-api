import AppError from "./AppError.js";

// Turns a route param like "5" into the number 5, or throws 400
const parseId = (value: string | undefined, name = "id"): number => {
  if (!value || !/^\d+$/.test(value)) {
    throw new AppError(400, `Invalid ${name}`);
  }
  const id = Number(value);
  // Postgres INT goes up to 2147483647
  if (id < 1 || id > 2147483647) {
    throw new AppError(400, `Invalid ${name}`);
  }
  return id;
};

export default parseId;
