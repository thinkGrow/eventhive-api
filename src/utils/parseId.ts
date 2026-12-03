import AppError from "./AppError.js";

const parseId = (value: string | undefined, name = "id"): number => {
  if (!value || !/^\d+$/.test(value)) {
    throw new AppError(400, `Invalid ${name}`);
  }
  const id = Number(value);
  if (id < 1 || id > 2147483647) {
    throw new AppError(400, `Invalid ${name}`);
  }
  return id;
};

export default parseId;
