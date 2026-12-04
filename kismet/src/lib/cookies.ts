/** Cookie names shared by the signup flow, the auth callback and the proxy. */

/** Set when someone enters an under-18 birthday; keeps them out of signup on this device. */
export const AGE_BLOCK_COOKIE = 'age_block'

/** The birthday entered before OAuth/email sign-in, applied to the new profile in the auth callback. */
export const DOB_COOKIE = 'signup_dob'
