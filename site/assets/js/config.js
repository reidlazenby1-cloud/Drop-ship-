/*
 * Store settings: edit these to rebrand the whole site.
 */
window.SITE = {
  name: 'Meridian',                 // brand name shown in the header, footer and page titles
  tagline: 'Fine Watches',
  currency: 'USD',
  locale: 'en-US',
  email: 'concierge@example.com',   // TODO: your real address
  phone: '+1 (555) 010-0199',        // TODO: your real number
  hours: 'Mon–Sat, 9am–6pm ET',
  // Checkout: 'enquiry' sends the bag as an order request by email.
  // Set to 'external' and fill checkoutUrl to hand off to Shopify, Stripe, etc.
  checkoutMode: 'enquiry',
  checkoutUrl: '',
  freeShippingNote: 'Complimentary insured shipping',
  warrantyMonths: 24,
  returnDays: 14
};
