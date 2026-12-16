import React, { useState, useRef, useEffect, useCallback } from 'react';
import icName from "../../assets/checkout/f-name.svg";
import icPhone from "../../assets/checkout/f-phone.svg";
import icAddress from "../../assets/checkout/f-address.svg";
import icLocality from "../../assets/checkout/f-locality.svg";
import icPincode from "../../assets/checkout/f-pincode.svg";

/** The frame's field glyphs, 16px, drawn in #a84300. */
const FieldIcon = ({ src }) => <img src={src} alt="" aria-hidden="true" className="size-4 shrink-0" />;
import { IconArrowRight } from "../../../components/icons/Icons";
import { useNavigate } from 'react-router-dom';
import OTPModal from '../otpModal';
import { createOrder } from '../../services/order';
import { sendOTP, verifyOTP, isBypassed } from '../../services/otp';

// Fields where we must NOT force uppercase (keeps digits correct).
const NO_UPPERCASE_FIELDS = new Set(['phone', 'pincode']);

// Single source of truth for the form fields.
const FIELD = {
  name: { name: 'name', label: 'Name', icon: <FieldIcon src={icName} />, type: 'text', placeholder: 'Your full name', autoComplete: 'name' },
  phone: { name: 'phone', label: 'Phone', icon: <FieldIcon src={icPhone} />, type: 'tel', inputMode: 'numeric', maxLength: 10, placeholder: '10-digit mobile number', prefix: '+91', autoComplete: 'tel' },
  address: { name: 'address', label: 'Address', icon: <FieldIcon src={icAddress} />, type: 'text', placeholder: 'Flat / house no, building, street', autoComplete: 'street-address' },
  area: { name: 'area', label: 'Locality / Area', icon: <FieldIcon src={icLocality} />, type: 'text', placeholder: 'Area' },
  pincode: { name: 'pincode', label: 'Pincode', icon: <FieldIcon src={icPincode} />, type: 'text', inputMode: 'numeric', maxLength: 6, placeholder: '560001', autoComplete: 'postal-code' },
};
const FULL_FIELDS = [FIELD.name, FIELD.phone, FIELD.address];
const ROW_FIELDS = [FIELD.area, FIELD.pincode];

const EMPTY_CUSTOMER = { name: '', phone: '', address: '', area: '', pincode: '' };

const sixDigits = (v) => String(v ?? '').replace(/\D/g, '').slice(0, 6);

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
    <div className="flex w-full min-w-0 flex-col gap-1">
      <label
        className="text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coMuted"
        htmlFor={`cd-${name}`}
      >
        {label} <span className="font-normal text-ck-planOrange">*</span>
      </label>
      <div
        className={`flex min-h-[48px] items-center gap-3 rounded-3xl bg-ck-coField px-4 py-[14px] transition ${
          error ? 'ring-2 ring-swiggy-red/40' : 'focus-within:ring-2 focus-within:ring-ck-planOrange/30'
        }`}
      >
        <span className="shrink-0 text-ck-coIconInk" aria-hidden="true">{icon}</span>
        {prefix && (
          <span className="shrink-0 border-r border-ck-cbMute/40 pr-[9px] text-base font-semibold tracking-[-0.08px] text-ck-signInk">
            {prefix}
          </span>
        )}
        <input
          {...inputProps}
          id={`cd-${name}`}
          name={name}
          className="min-w-0 flex-1 bg-transparent text-base font-medium text-ck-coInkStrong outline-none placeholder:font-medium placeholder:text-ck-coMuted sm:text-sm"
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

/**
 * The delivery-details form that closes the CaterBox flow.
 *
 * `configuredPincode` is the pincode the order was actually BUILT on, carried
 * down from the first step. It is not a convenience default: that pincode was
 * checked for serviceability, resolved to a delivery area, and that area decided
 * which kitchens and which combos were offered two steps ago. So it is
 * pre-filled here — nobody should retype what they already told us — and it
 * stays editable, but editing it invalidates the menu sitting in the cart.
 *
 * Before this, the field started blank and was free to disagree with the
 * configured pincode. An order could be filed for delivery to one pincode while
 * routed to a kitchen chosen for another, with nothing anywhere flagging it.
 */
export default function ContactUs({ orderData, occasion = null, configuredPincode = '', onBusyChange }) {
  const navigate = useNavigate();

  const configured = sixDigits(configuredPincode);
  const [customerData, setCustomerData] = useState({ ...EMPTY_CUSTOMER, pincode: configured });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);

  /*
    The sticky bar on the checkout page fires this form through
    requestSubmit(), so it has no idea the order is in flight — pressing it
    looked like nothing happened for as long as the POST took. Publishing the
    busy flag lets the bar show the same spinner the in-form button does.
  */
  useEffect(() => { onBusyChange?.(submitting); }, [submitting, onBusyChange]);

  const isMountedRef = useRef(true);
  // one idempotency key per checkout attempt; rotated after a successful order
  const idempotencyKeyRef = useRef(newIdempotencyKey());

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  /*
   * Adopt the configured pincode when it arrives.
   *
   * On a normal walk through the flow it is present on first render and this
   * does nothing. It matters when the route state resolves a tick later: the
   * field would otherwise sit blank, and the untouched blank would read as a
   * deliberate change away from the configured value.
   */
  useEffect(() => {
    if (!configured) return;
    setCustomerData((prev) => (prev.pincode === '' ? { ...prev, pincode: configured } : prev));
  }, [configured]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    /*
     * The pincode is normalised to digits as it is typed, not just validated
     * afterwards. A pasted "560 034" is unambiguously a pincode, but it fails
     * the 6-digit test and — now that the field is pre-filled and compared
     * against the configured pincode — would also read as a change away from a
     * value it actually matches. Stripping on input removes both traps.
     */
    const next = name === 'pincode'
      ? sixDigits(value)
      : (NO_UPPERCASE_FIELDS.has(name) ? value : value.toUpperCase());
    setCustomerData((prev) => ({ ...prev, [name]: next }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }, []);

  /*
   * Has the delivery pincode moved away from the one the order was built on?
   *
   * Only meaningful when we know what it was built on — a deep link straight to
   * checkout has no configured pincode, and there is then nothing to contradict.
   */
  const typedPincode = sixDigits(customerData.pincode);
  const pincodeChanged = !!configured && typedPincode !== configured;
  // The restart can only be offered once the new value is actually a pincode;
  // mid-edit (`5600`) the warning shows but the button stays disabled.
  const canRestart = pincodeChanged && isValidPincode(typedPincode);

  /**
   * Start again from step one, carrying the new pincode over.
   *
   * A different pincode can resolve to a different delivery area, and the area
   * is what decided which kitchens, box sizes and meal slots were on offer — so
   * the menu in the cart may be unserviceable at the new address. Rather than
   * guess which parts survive, the flow restarts; the first step re-runs its own
   * serviceability check on the seeded pincode, so there is no second
   * implementation of that rule here. `/caterbox` clears storage on mount, which
   * is what makes this a genuinely clean restart.
   */
  const restartWithNewPincode = useCallback(() => {
    navigate('/caterbox', { state: { pincode: typedPincode } });
  }, [navigate, typedPincode]);

  const keepConfiguredPincode = useCallback(() => {
    setCustomerData((prev) => ({ ...prev, pincode: configured }));
    setErrors((prev) => (prev.pincode ? { ...prev, pincode: '' } : prev));
  }, [configured]);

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

    /*
     * Never file an order whose delivery pincode disagrees with the one it was
     * built for: the kitchen was chosen for the configured area, so this would
     * be an order routed to one place and delivered to another. The customer
     * either restarts on the new pincode or goes back to the configured one.
     */
    if (pincodeChanged) {
      setSubmitError(
        `This order was put together for ${configured}. To deliver to ${typedPincode || 'another pincode'}, `
        + 'start again so we can show you the kitchens and menus that serve it.',
      );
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
  }, [submitting, customerData.phone, customerData.pincode, orderData?.date, orderData?.menu_sections, orderData?.services, placeOrder, pincodeChanged, configured, typedPincode]);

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
      {/* The id lets the page's mobile sticky bar submit this form from
          outside it — see checkout/index.jsx. */}
      <form id="ck-checkout-form" className="flex w-full flex-col gap-[14px]" onSubmit={handleRequestOtp} noValidate>
        {FULL_FIELDS.map(renderField)}
        <div className="flex items-start justify-center gap-3">{ROW_FIELDS.map(renderField)}</div>

        {/*
          Changing the pincode here is allowed, but it cannot be absorbed
          quietly: the menu in the cart was assembled from the kitchens serving
          the configured area. Say that plainly, then offer the only two honest
          ways out — restart on the new pincode, or go back to the old one.
        */}
        {pincodeChanged && (
          <div
            className="flex flex-col gap-3 rounded-[18px] border border-amber-300 bg-amber-50 px-4 py-3.5"
            role="alert"
          >
            <p className="text-[13px] font-semibold leading-[19px] text-amber-900">
              You&apos;ve changed the delivery pincode{configured ? ` from ${configured}` : ''}.
            </p>
            <p className="text-[13px] leading-[19px] text-amber-800">
              This order&apos;s menu comes from the kitchens that deliver to{' '}
              <strong className="font-bold">{configured}</strong>, so it may not be available at a
              different pincode. We&apos;ll need to start again to show you what&apos;s on offer
              there — your date and details are quick to re-enter.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={restartWithNewPincode}
                disabled={!canRestart}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ck-planOrange px-5 text-[14px] font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70"
              >
                {canRestart ? `Start again with ${typedPincode}` : 'Enter all 6 digits to continue'}
                {canRestart && <IconArrowRight size={13} />}
              </button>
              <button
                type="button"
                onClick={keepConfiguredPincode}
                className="inline-flex h-11 items-center justify-center rounded-full border border-amber-400 bg-white px-5 text-[14px] font-bold text-amber-900 transition hover:bg-amber-100"
              >
                Keep {configured}
              </button>
            </div>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting || pincodeChanged}
            className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ck-coAccent text-[15px] font-bold text-ck-coInkStrong transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-coAccent/40 disabled:text-ck-coInkStrong/50"
          >
            {submitting ? 'Please wait…' : 'Confirm order'}
            {!submitting && !pincodeChanged && <IconArrowRight size={13} />}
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
