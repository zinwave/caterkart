import axios from 'axios';
import { combos_api_base } from './config';

export const fetchCombos = async ({ mealSlot, boxType, veg, area } = {}) => {
    const params = {};
    if (mealSlot) params.mealSlot = mealSlot;
    if (boxType != null) params.boxType = boxType;
    // The serviceable region, so the menu only ever offers boxes a kitchen
    // near the customer can actually cook.
    if (area) params.area = area;
    // Only ever sent as `true`, to narrow the list to vegetarian boxes. A
    // mixed table wants both, so there is no "non-veg only" filter.
    if (veg === true) params.veg = true;
    const response = await axios.get(combos_api_base, { params });
    return response.data;
};

/**
 * Which meal slots and box sizes can actually be served, as
 * `{ "Breakfast": [3, 8], "Lunch/Dinner": [3] }`.
 *
 * `diet` is "veg" or "mixed" — mixed is stricter, because that order needs a
 * veg box AND a non-veg box, so a slot with only one side cannot fulfil it.
 * `area` is the serviceable region the pincode resolved to.
 */
export const fetchComboAvailability = async ({ area, diet } = {}) => {
    const params = {};
    if (area) params.area = area;
    if (diet) params.diet = diet;
    const response = await axios.get(`${combos_api_base}/availability`, { params });
    return response.data || {};
};

export const createCombo = async (combo) => {
    const response = await axios.post(combos_api_base, combo);
    return response.data;
};

export const updateCombo = async (id, combo) => {
    const response = await axios.put(`${combos_api_base}/${encodeURIComponent(id)}`, combo);
    return response.data;
};

export const deleteCombo = async (id) => {
    const response = await axios.delete(`${combos_api_base}/${encodeURIComponent(id)}`);
    return response.data;
};
