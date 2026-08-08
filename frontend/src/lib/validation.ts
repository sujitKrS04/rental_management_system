/**
 * validation.ts
 *
 * Mirrors the backend Zod schemas that affect portal-facing forms.
 * Any change to backend schema MUST be reflected here.
 *
 * Backend source: backend/src/modules/orders/orders.service.ts → CreateOrderSchema
 */
import { z } from 'zod';

// ── Shared Address ─────────────────────────────────────────────────────────────

export const AddressSchema = z.object({
  line1:      z.string().min(1, 'Street address is required'),
  line2:      z.string().optional(),
  city:       z.string().min(1, 'City is required'),
  state:      z.string().min(1, 'State is required'),
  postalCode: z.string().min(4, 'Valid postal code required'),
  country:    z.string().min(1, 'Country is required'),
  phone:      z.string().min(6, 'Valid phone number required'),
});

// ── Checkout ──────────────────────────────────────────────────────────────────

export const CheckoutSchema = z.object({
  deliveryMethod: z.enum(['SHIPPING', 'STORE_PICKUP']),

  // Address only required when shipping
  shippingAddress: z
    .object({
      line1:      z.string().min(1, 'Street address is required'),
      line2:      z.string().optional(),
      city:       z.string().min(1, 'City is required'),
      state:      z.string().min(1, 'State is required'),
      postalCode: z.string().min(4, 'Valid postal code required'),
      country:    z.string().min(1, 'Country is required'),
      phone:      z.string().min(6, 'Valid phone number required'),
    })
    .optional(),

  // Payment fields (demo — not sent to server, validated for UX completeness)
  cardNumber: z.string().min(15, 'Enter a valid card number').max(19),
  expiry:     z
    .string()
    .regex(/^\d{2}\/\d{2}$/, 'Use MM/YY format'),
  cvv:        z.string().min(3, 'CVV must be 3–4 digits').max(4),
}).superRefine((data, ctx) => {
  if (data.deliveryMethod === 'SHIPPING') {
    if (!data.shippingAddress || !data.shippingAddress.line1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Shipping address required', path: ['shippingAddress.line1'] });
    }
    if (!data.shippingAddress?.city) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'City is required', path: ['shippingAddress.city'] });
    }
    if (!data.shippingAddress?.state) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'State is required', path: ['shippingAddress.state'] });
    }
    if (!data.shippingAddress?.postalCode) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Postal code is required', path: ['shippingAddress.postalCode'] });
    }
    if (!data.shippingAddress?.phone) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Phone is required', path: ['shippingAddress.phone'] });
    }
  }
});

export type CheckoutInput = z.infer<typeof CheckoutSchema>;
