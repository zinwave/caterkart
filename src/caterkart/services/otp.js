import axios from 'axios';
import { verify_api_base } from './config';
import { setToken } from './authToken';

/**
 * Customer phone verification.
 *
 * There is no client-side on/off switch here, deliberately. The SERVER decides:
 * while it has OTP_BYPASS set, `send-otp` sends no SMS, answers 'bypassed' and
 * returns the JWT immediately, so callers check `isBypassed(res)` and skip their
 * code screen. Drop OTP_BYPASS and the same code starts asking for a real code
 * again — no frontend change, no flag to forget in one of two places.
 *
 * What must NOT be done is skipping this call altogether while the gate is off.
 * Every CaterBox write is bound to the caller's token: `POST /ck/order` takes
 * the customer's phone from it rather than the body, and `GET /ck/order/track`
 * uses it to refuse one customer reading another's orders. No token means 401,
 * not a convenient shortcut.
 *
 * Staff never use any of this; they sign in with a password (see staffAuth.js).
 */
export const sendOTP = async (number) => {
    const phone = `+91${number}`;
    const response = await axios.post(`${verify_api_base}/send-otp`, { phone });
    // A bypassed send already carries the JWT, exactly like a successful verify.
    if (response.data?.token) setToken(response.data.token);
    return response.data;
};

export const verifyOTP = async (number, code) => {
    const phone = `+91${number}`;
    const response = await axios.post(`${verify_api_base}/verify-otp`, { phone, code });
    // On success the backend returns a JWT — persist it so subsequent staff/
    // customer API calls are authenticated (the axios interceptor attaches it).
    if (response.data?.token) setToken(response.data.token);
    return response.data;
};

/** True when the server verified nothing and the caller may proceed as-is. */
export const isBypassed = (res) => (res?.status ?? res) === 'bypassed';
