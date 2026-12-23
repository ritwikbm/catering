import { z } from "zod";

const bdPhone = /^(\+880|0)1[3-9]\d{8}$/;

export const registerSchema = z
  .object({
    accountType: z.enum(["customer", "corporate", "vendor"]),
    fullName: z.string().trim().min(2, "Full name is required"),
    email: z.string().trim().email("Enter a valid email"),
    phone: z.string().trim().regex(bdPhone, "Enter a valid Bangladesh number (+8801XXXXXXXXX)"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    companyName: z.string().trim().optional(),
    businessName: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.accountType === "corporate" && (!data.companyName || data.companyName.length < 2)) {
      ctx.addIssue({
        code: "custom",
        path: ["companyName"],
        message: "Company name is required",
      });
    }
    if (data.accountType === "vendor" && (!data.businessName || data.businessName.length < 2)) {
      ctx.addIssue({
        code: "custom",
        path: ["businessName"],
        message: "Business name is required",
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
