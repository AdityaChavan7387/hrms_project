import { Response } from 'express';

export const sendSuccess = (res: Response, data: any, statusCode = 200) => {
  return res.status(statusCode).json({ success: true, data });
};

export const sendList = (
  res: Response,
  data: any[],
  pagination: { page: number; limit: number; total: number }
) => {
  return res.status(200).json({ success: true, data, pagination });
};