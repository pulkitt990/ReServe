import React, { useState } from 'react';
import { X, Utensils, ShieldCheck, Thermometer, PackageCheck } from 'lucide-react';
import {
  ACTIVE_DONOR_PROFILE,
  defaultPackagingForFoodType,
  defaultStorageForFoodType,
} from '../data/mockReServeData';

const ALLERGEN_OPTIONS = ['Dairy', 'Gluten', 'Nuts', 'Soy', 'None'];

export default function CreateListingModal({ isOpen, onClose, onCreateListing, setNotification }) {
  const [title, setTitle] = useState('');
  const [foodType, setFoodType] = useState('cooked_meals');
  const [quantityMeals, setQuantityMeals] = useState('45');
  const [description, setDescription] = useState('');
  const [pickupAddress, setPickupAddress] = useState(ACTIVE_DONOR_PROFILE.address);
  const [prepHrs, setPrepHrs] = useState('1');
  const [expiryHrs, setExpiryHrs] = useState('4');
  const [dietaryFlags, setDietaryFlags] = useState(['vegetarian']);
  const [allergens, setAllergens] = useState([]);
  const [storageTemp, setStorageTemp] = useState('hot_65c');
  const [packagingCondition, setPackagingCondition] = useState('sealed_containers');
  const [pickupNotes, setPickupNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const toggleFlag = (flag) => {
    setDietaryFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const toggleAllergen = (item) => {
    if (item === 'None') {
      setAllergens((prev) => (prev.includes('None') ? [] : ['None']));
      return;
    }
    setAllergens((prev) => {
      const cleaned = prev.filter((a) => a !== 'None');
      return cleaned.includes(item)
        ? cleaned.filter((a) => a !== item)
        : [...cleaned, item];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const qtyNum = parseInt(quantityMeals, 10);
    const expNum = parseFloat(expiryHrs);

    if (!title.trim()) {
      setErrorMsg('Please enter a food listing title.');
      return;
    }
    if (!qtyNum || qtyNum <= 0) {
      setErrorMsg('Meal quantity must be greater than zero.');
      return;
    }
    if (!expNum || expNum <= 0) {
      setErrorMsg('Hours until expiry must be positive.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateListing({
        title: title.trim(),
        food_type: foodType,
        quantity_meals: qtyNum,
        description: description.trim() || 'Fresh surplus prepared today and ready for rescue dispatch.',
        pickup_address: pickupAddress.trim() || ACTIVE_DONOR_PROFILE.address,
        prep_hrs: parseFloat(prepHrs) || 1,
        expiry_hrs: expNum,
        dietary_flags: dietaryFlags,
        allergens,
        storage_temp: storageTemp,
        packaging_condition: packagingCondition,
        pickup_notes: pickupNotes.trim() || 'Service dock / rear kitchen counter.',
      });

      setTitle('');
      setDescription('');
      setPickupNotes('');
      onClose();
    } catch (err) {
      console.error('Failed to create listing:', err);
      setErrorMsg('Could not publish surplus batch. Please check connection and retry.');
      if (setNotification) {
        setNotification('Failed to post listing.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-listing-title"
    >
      <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-[#52B788]/40 rounded-[2rem] w-full max-w-xl p-6 sm:p-8 shadow-2xl relative text-[#18241F] dark:text-stone-100 my-auto max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close create listing modal"
          className="absolute top-5 right-5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#E4E0D4] dark:bg-stone-800 hover:bg-[#DBD6C7] dark:hover:bg-stone-700 text-[#18241F] dark:text-stone-300 transition-colors cursor-pointer border border-[#1B4332]/15 dark:border-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-12">
          <div className="w-11 h-11 rounded-2xl bg-[#1B4332] border border-[#52B788]/40 flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5 text-[#52B788]" />
          </div>
          <div>
            <h2 id="create-listing-title" className="text-2xl font-display font-black text-[#18241F] dark:text-white">
              Post Surplus Batch
            </h2>
            <p className="text-xs text-[#495750] dark:text-stone-400">
              AI dispatch calculates perishability buffer, allergens, and nearest verified NGO.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-[#FBEAE8] dark:bg-red-500/15 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-200 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="modal-title" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
              Food Item Title *
            </label>
            <input
              id="modal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fresh Veg Pulao & Raita Trays"
              className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white placeholder-[#7A8680] dark:placeholder-stone-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-food-type" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
                Food Category
              </label>
              <select
                id="modal-food-type"
                value={foodType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setFoodType(nextType);
                  setStorageTemp(defaultStorageForFoodType(nextType));
                  setPackagingCondition(defaultPackagingForFoodType(nextType));
                }}
                className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white"
              >
                <option value="cooked_meals">Cooked Meals</option>
                <option value="bakery">Bakery &amp; Bread</option>
                <option value="produce">Fresh Produce</option>
                <option value="packaged">Packaged Goods</option>
                <option value="beverages">Beverages</option>
              </select>
            </div>

            <div>
              <label htmlFor="modal-qty" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
                Estimated Meals *
              </label>
              <input
                id="modal-qty"
                type="number"
                value={quantityMeals}
                onChange={(e) => setQuantityMeals(e.target.value)}
                className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-prep" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
                Prepared Hrs Ago
              </label>
              <input
                id="modal-prep"
                type="number"
                step="0.5"
                value={prepHrs}
                onChange={(e) => setPrepHrs(e.target.value)}
                className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="modal-expiry" className="block text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#E8A33D] mb-1.5">
                Safe Window (Hours Left) *
              </label>
              <input
                id="modal-expiry"
                type="number"
                step="0.5"
                value={expiryHrs}
                onChange={(e) => setExpiryHrs(e.target.value)}
                className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#B45309]/40 dark:border-[#E8A33D]/40 focus:border-[#E8A33D] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white"
              />
            </div>
          </div>

          {/* Food Safety & Temperature */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-temp" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
                <Thermometer className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" />
                Storage Temp
              </label>
              <select
                id="modal-temp"
                value={storageTemp}
                onChange={(e) => setStorageTemp(e.target.value)}
                className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
              >
                <option value="hot_65c">Hot Hold (&gt;= 65°C)</option>
                <option value="chilled_4c">Chilled (&lt;= 4°C)</option>
                <option value="ambient">Ambient / Dry Sealed</option>
              </select>
            </div>
            <div>
              <label htmlFor="modal-packaging" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" />
                Packaging Condition
              </label>
              <select
                id="modal-packaging"
                value={packagingCondition}
                onChange={(e) => setPackagingCondition(e.target.value)}
                className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
              >
                <option value="sealed_containers">Sealed Catering Pans</option>
                <option value="sealed_crates">Sealed Kraft Bakery Crates</option>
                <option value="ventilated_crates">Ventilated Produce Crates</option>
                <option value="cambro_insulated">Insulated Cambro Crates</option>
                <option value="individual_packs">Individual Tamper-Evident Packs</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="modal-address" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
              Pickup Address
            </label>
            <input
              id="modal-address"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#18241F] dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="modal-desc" className="block text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5">
              Handling &amp; Container Notes
            </label>
            <textarea
              id="modal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Packed in 3 foil hotel pans at loading dock B"
              className="w-full bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-[#18241F] dark:text-white placeholder-[#7A8680] dark:placeholder-stone-500 resize-none"
            />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
              Allergen Disclosure
            </div>
            <div className="flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((alg) => {
                const active = allergens.includes(alg);
                return (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => toggleAllergen(alg)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B45309] text-white border-[#B45309]'
                        : 'bg-[#F5F3EC] dark:bg-stone-900 text-[#3E4C45] dark:text-stone-300 border-[#1B4332]/20 dark:border-stone-700'
                    }`}
                  >
                    {alg === 'None' ? 'No Top Allergens' : `Contains ${alg}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {['vegetarian', 'halal', 'vegan', 'sealed_trays'].map((flag) => {
              const active = dietaryFlags.includes(flag);
              return (
                <button
                  key={flag}
                  type="button"
                  onClick={() => toggleFlag(flag)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#DCECE1] dark:bg-[#1B4332] border-[#2D6A4F] dark:border-[#52B788] text-[#1B4332] dark:text-[#52B788]'
                      : 'bg-[#F5F3EC] dark:bg-stone-900 border-[#1B4332]/20 dark:border-stone-700 text-[#495750] dark:text-stone-400 hover:border-stone-500'
                  }`}
                >
                  {flag.replace('_', ' ')}
                </button>
              );
            })}
          </div>

          <div className="pt-3 flex items-center justify-between gap-3 border-t border-[#1B4332]/15 dark:border-stone-800">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#495750] dark:text-stone-400">
              <ShieldCheck className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0" />
              Verified Donor Dispatch
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 py-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish & Find NGO Match'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
