import Joi from "@hapi/joi";
import mongoose from "mongoose";
import type { NextFunction, Request, Response } from "express";

const validationUtility = (req: Request, res: Response, body: object) => {
  const schema = Joi.object(body);
  const { error } = schema.validate(req.body);
  if (error) {
    res.status(400).json({
      message: error?.details[0]?.message.replace("/", "").replace(/"/g, ""),
    });
    return;
  }
};

export const validateNewBlog = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  validationUtility(req, res, {
    title: Joi.string().required().trim(),
    content: Joi.string().required().trim(),
    image: Joi.string().allow("").trim(),
  });
  next();
};

export const validateUpdateBlog = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  // 1. validate body
  validationUtility(req, res, {
    title: Joi.string().trim().allow(""),
    content: Joi.string().trim().allow(""),
    image: Joi.string().trim().allow(""),
  });
  //   2. check id
  const { id } = req.params as { id: string };
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Not Found" });
    return;
  }
  next();
};
