import axios from 'axios';
import { admins_api_base, staff_api_base } from './config';
import { setToken } from './authToken';

/**
 * Staff sign-in: phone + password, not an OTP.
 *
 * The console is a different risk from a customer placing an order — it can read
 * every order and payout — so it does not ride on phone verification, and in
 * particular is unaffected by the OTP bypass.
 */
export const adminLogin = async (number, password) => {
    const phone = `+91${number}`;
    const response = await axios.post(`${staff_api_base}/login`, { phone, password });
    if (response.data?.token) setToken(response.data.token);
    return response.data;
};

/** Set or change a staff password. Requires being signed in already. */
export const setStaffPassword = async (number, password) => {
    const phone = `+91${number}`;
    const response = await axios.post(`${admins_api_base}/password`, { phone, password });
    return response.data;
};
