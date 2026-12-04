import React, { useState, useRef, useEffect, useCallback } from 'react';
import { IconArrowRight, IconHome, IconMapPin, IconPhone, IconUser } from "../../../components/icons/Icons";
import { useNavigate } from 'react-router-dom';
import OTPModal from '../otpModal';
import { createOrder } from '../../services/order';
import { sendOTP, verifyOTP, isBypassed } from '../../services/otp';

// Fields where we must NOT force uppercase (keeps digits correct).
const NO_UPPERCASE_FIELDS = new Set(['phone', 'pincode']);

// Single source of truth for the form fields.
const FIELD = {
  name: { name: 'name', label: 'Name', icon: <IconUser />, type: 'text', placeholder: 'Your full name', autoComplete: 'name' },
  phone: { name: 'phone', label: 'Phone', icon: <IconPhone />, type: 'tel', inputMode: 'numeric', maxLength: 10, placeholder: '10-digit mobile number', prefix: '+91', autoComplete: 'tel' },
  address: { name: 'address', label: 'Address', icon: <IconHome />, type: 'text', placeholder: 'Flat / house no, building, street', autoComplete: 'street-address' },
  area: { name: 'area', label: 'Locality / Area', icon: <IconMapPin />, type: 'text', placeholder: 'Area' },
  pincode: { name: 'pincode', label: 'Pincode', icon: <IconMapPin />, type: 'text', inputMode: 'numeric', maxLength: 6, placeholder: '560001', autoComplete: 'postal-code' },
};
const FULL_FIELDS = [FIELD.name, FIELD.phone, FIELD.address];
const ROW_FIELDS = [FIELD.area, FIELD.pincode];

const EMPTY_CUSTOMER = { name: '', phone: '', address: '', area: '', pincode: '' };

const isValidPhone = (p) => /^\d{10}$/.test(p);
const isValidPincode = (p) => /^\d{6}$/.test(p);

// Stable per-attempt key so a retry / double-submit (e.g. lost response after a
// successful write) doesn't create a duplicate order — the backend dedupes on it.
const newIdempotencyKey = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `ck-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

/**
 * A single labelled, icon-prefixed input — Figma 1:3423.
 *
 * 11px uppercase label with an orange asterisk, over a 52px #faf2ee field
 * with an 18px radius. Memoised so untouched fields don't re-render.
 */
const Field = React.memo(function Field({ field, value, error, onChange }) {
  const { name, label, icon, prefix, ...inputProps } = field;
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      <label
        className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] text-ck-signBody"
        htmlFor={`cd-${name}`}
      >
        {label} <span className="font-normal text-ck-planOrange">*</span>
      </label>
      <div
        className={`flex h-[52px] items-center gap-3 rounded-[18px] bg-ck-planWell px-4 transition ${
          error ? 'ring-2 ring-swiggy-red/40' : 'focus-within:ring-2 focus-within:ring-ck-planOrange/30'
        }`}
      >
        <span className="shrink-0 text-ck-planOrange" aria-hidden="true">{icon}</span>
        {prefix && (
          <span className="shrink-0 border-r border-ck-cbMute/40 pr-[9px] text-base font-semibold tracking-[-0.08px] text-ck-signInk">
            {prefix}
          </span>
        )}
        <input
          {...inputProps}
          id={`cd-${name}`}
          name={name}
          className="min-w-0 flex-1 bg-transparent text-sm text-ck-signInk outline-none placeholder:text-ck-dlgHint"
          required
          aria-invalid={!!error}
          value={value}
          onChange={onChange}
        />
      </div>
      {error && <span className="text-xs font-semibold text-swiggy-red">{error}</span>}
    </div>
  );
});

export default function ContactUs({ orderData, occasion = null }) {
  const navigate = useNavigate();

  const [customerData, setCustomerData] = useState(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);

  const isMountedRef = useRef(true);
  // one idempotency key per checkout attempt; rotated after a successful order
  const idempotencyKeyRef = useRef(newIdempotencyKey());

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    const next = NO_UPPERCASE_FIELDS.has(name) ? value : value.toUpperCase();
    setCustomerData((prev) => ({ ...prev, [name]: next }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }, []);

  // The write itself, shared by the verified and the bypassed path.
  const placeOrder = useCallback(async () => {
    setShowOtpModal(false);
    const saved = await createOrder({ ...orderData, customerData, idempotencyKey: idempotencyKeyRef.current });
    // success — rotate the key so a brand-new order later isn't deduped away
    idempotencyKeyRef.current = newIdempotencyKey();
    // The confirmation is a page (Figma 5:273), not the dialog this used to
    // open: it carries the order id, menu and total, which is a receipt people
    // screenshot and come back to — behaviour a dismissible modal cannot offer.
    // `replace` so Back returns to the menu rather than resubmitting checkout.
    navigate('/caterbox/order-confirmed', {
      replace: true,
      // `occasion` travels separately: orderData.eventType holds the
      // packaging choice on the CaterBox path, so the real occasion would
      // otherwise be gone by the time the confirmation renders.
      state: { saved, orderData, customerData, occasion },
    });
  }, [customerData, orderData, occasion, navigate]);

  // Step 1 — validate, then confirm the order (via an OTP when the gate is on).
  const handleRequestOtp = useCallback(async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!isValidPhone(customerData.phone)) nextErrors.phone = 'Enter a valid 10-digit phone number.';
    if (!isValidPincode(customerData.pincode)) nextErrors.pincode = 'Enter a valid 6-digit pincode.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    // A delivery date & time is mandatory so every order is scheduled.
    if (!orderData?.date) {
      setSubmitError('Please pick a delivery date & time above before placing your order.');
      return;
    }

    /*
     * An empty order was placeable: with nothing in the cart the rail showed
     * ₹0.00 and Confirm stayed live, so a customer could file a zero-item,
     * zero-rupee order that the kitchen cannot act on. Services alone are a
     * legitimate order (a live counter with no boxes), so the check is that
     * SOMETHING was bought, not specifically food.
     */
    const lines = Array.isArray(orderData?.menu_sections) ? orderData.menu_sections.length : 0;
    const services = Array.isArray(orderData?.services) ? orderData.services.length : 0;
    if (lines + services === 0) {
      setSubmitError('Your order is empty — please add at least one item before placing it.');
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      // Always call this: it is what mints the customer token POST /ck/order
      // binds the order to. While the server has OTP_BYPASS set it sends no SMS
      // and returns the token straight away, so there is no code screen to show.
      const res = await sendOTP(customerData.phone);
      if (isBypassed(res)) {
        await placeOrder();
        return;
      }
      if (isMountedRef.current) setShowOtpModal(true);
    } catch (error) {
      console.error('order confirmation failed', error);
      if (isMountedRef.current) setSubmitError(getErrorMessage(error, 'Could not place your order. Please try again.'));
    } finally {
      if (isMountedRef.current) setSubmitting(false);
    }
  }, [submitting, customerData.phone, customerData.pincode, orderData?.date, orderData?.menu_sections, orderData?.services, placeOrder]);

  // Step 2 — verify the OTP, then place the order.
  const handleVerifyAndOrder = useCallback(async (otp) => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await verifyOTP(customerData.phone, otp);
      await placeOrder();
    } catch (error) {
      console.error('OTP verify / order submit failed', error);
      if (isMountedRef.current) setSubmitError(getErrorMessage(error, 'Something went wrong. Please try again.'));
    } finally {
      if (isMountedRef.current) setSubmitting(false);
    }
  }, [submitting, customerData.phone, placeOrder]);

  const renderField = (field) => (
    <Field
      key={field.name}
      field={field}
      value={customerData[field.name]}
      error={errors[field.name] || ''}
      onChange={handleChange}
    />
  );

  return (
    <>
      <OTPModal
        showModal={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        onSubmit={handleVerifyAndOrder}
        phone={customerData.phone}
        loading={submitting}
      />
      <form className="flex w-full flex-col gap-4" onSubmit={handleRequestOtp} noValidate>
        {FULL_FIELDS.map(renderField)}
        <div className="flex items-start justify-center gap-4">{ROW_FIELDS.map(renderField)}</div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-xl font-bold tracking-[-0.3px] text-white shadow-[0_8px_24px_-4px_rgba(249,127,26,0.35),0_2px_6px_-1px_rgba(249,127,26,0.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70 disabled:shadow-none"
          >
            {submitting ? 'Please wait…' : 'Confirm order'}
            {!submitting && <IconArrowRight size={13} />}
          </button>

          {/*
            Says plainly what happens next. Confirming does not take payment
            and does not finalise the menu — a person calls, and the details
            are settled then. Better to set that expectation here than let
            someone press the button expecting a finished transaction.
          */}
          <p className="pt-3 text-center text-[13px] leading-[19px] text-ck-body">
            No payment is taken now. Our team will call you shortly to confirm your
            order, walk through any customisation, and help with the rest.
          </p>
        </div>

        {submitError && (
          <div className="rounded-[18px] bg-red-50 px-4 py-2.5 text-[13px] font-semibold text-swiggy-red" role="alert">
            {submitError}
          </div>
        )}
      </form>
    </>
  );
}
