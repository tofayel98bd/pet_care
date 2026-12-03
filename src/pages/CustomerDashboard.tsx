import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  Calendar,
  CheckCircle2,
  LogOut,
  Plus,
  Printer,
  ShoppingBag,
  Siren,
  Syringe,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { PushToggle } from '../components/PushToggle';

interface ClientPet {
  id: number;
  name: string;
  species: string;
  breed?: string;
  age: string;
  weight?: string;
  vaccinationNotes?: string;
  medicalNotes?: string;
  nextVaccineDate?: string;
}

function getVaccineBadge(nextDate?: string): { label: string; className: string } | null {
  if (!nextDate) return null;
  const target = new Date(nextDate);
  if (Number.isNaN(target.getTime())) return null;
  const diffDays = Math.ceil((target.getTime() - Date.now()) / 86_400_000);
  if (diffDays < 0) {
    return {
      label: `Overdue (${Math.abs(diffDays)}d)`,
      className: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
    };
  }
  if (diffDays <= 14) {
    return {
      label: diffDays === 0 ? 'Due Today' : `Due in ${diffDays}d`,
      className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    };
  }
  return {
    label: `Due ${nextDate}`,
    className: 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  };
}

interface ClientOrder {
  id: number;
  transactionId: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  orderDate: string;
}

interface ClientEmergency {
  id: number;
  category: string;
  area: string;
  location: string;
  description: string;
  status: string;
  updated: string;
}

interface ClientAppointment {
  id: number;
  petName: string;
  species: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  visitType: string;
  status: string;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function CustomerDashboard() {
  const { user, logout } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [pets, setPets] = useState<ClientPet[]>([]);
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [emergencies, setEmergencies] = useState<ClientEmergency[]>([]);
  const [appointments, setAppointments] = useState<ClientAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState('Dog');
  const [petBreed, setPetBreed] = useState('');
  const [petAge, setPetAge] = useState('');
  const [petWeight, setPetWeight] = useState('');
  const [vaccinationNotes, setVaccinationNotes] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [nextVaccineDate, setNextVaccineDate] = useState('');
  const [addingPet, setAddingPet] = useState(false);

  const [editingPetId, setEditingPetId] = useState<number | null>(null);
  const [editBreed, setEditBreed] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editVacNotes, setEditVacNotes] = useState('');
  const [editMedNotes, setEditMedNotes] = useState('');
  const [editVacDate, setEditVacDate] = useState('');

  const [receiptData, setReceiptData] = useState<
    | { type: 'order'; item: ClientOrder }
    | { type: 'appointment'; item: ClientAppointment }
    | null
  >(null);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, o, e, a] = await Promise.all([
        apiFetch<ClientPet[]>('/api/client/pets'),
        apiFetch<ClientOrder[]>('/api/client/orders'),
        apiFetch<ClientEmergency[]>('/api/client/emergencies'),
        apiFetch<ClientAppointment[]>('/api/appointments'),
      ]);
      setPets(p);
      setOrders(o);
      setEmergencies(e);
      setAppointments(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddPet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petName.trim()) return;
    setAddingPet(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch('/api/client/pets', {
        method: 'POST',
        body: JSON.stringify({
          name: petName,
          species: petSpecies,
          breed: petBreed,
          age: petAge || '1 year',
          weight: petWeight,
          vaccinationNotes,
          medicalNotes,
          nextVaccineDate,
        }),
      });
      setPetName('');
      setPetBreed('');
      setPetAge('');
      setPetWeight('');
      setVaccinationNotes('');
      setMedicalNotes('');
      setNextVaccineDate('');
      setNotice('Digital Pet Health Card saved.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save pet profile.');
    } finally {
      setAddingPet(false);
    }
  };

  const startEditVaccine = (pet: ClientPet) => {
    setEditingPetId(pet.id);
    setEditBreed(pet.breed || '');
    setEditWeight(pet.weight || '');
    setEditVacNotes(pet.vaccinationNotes || '');
    setEditMedNotes(pet.medicalNotes || '');
    setEditVacDate(pet.nextVaccineDate || '');
  };

  const savePetVaccine = async (id: number) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/client/pets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          breed: editBreed,
          weight: editWeight,
          vaccinationNotes: editVacNotes,
          medicalNotes: editMedNotes,
          nextVaccineDate: editVacDate,
        }),
      });
      setEditingPetId(null);
      setNotice('Pet health card updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update pet health card.');
    }
  };

  const enableVaccinePushReminder = async (pet: ClientPet) => {
    setError(null);
    setNotice(null);
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      await apiFetch('/api/v1/realtime/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: `webpush://${window.location.origin}/client`,
          topics: ['emergency-updates', 'order-status', 'vaccine-reminders'],
        }),
      });
      setNotice(
        `Vaccine push reminder enabled for ${pet.name}${pet.nextVaccineDate ? ` (${pet.nextVaccineDate})` : ''}.`,
      );
    } catch {
      setError('Could not enable vaccine push reminder.');
    }
  };

  const cancelAppointment = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Cancelled' }),
      });
      setNotice(`Appointment #${id} cancelled.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeletingAccount(true);
    setError(null);
    try {
      await apiFetch('/api/v1/auth/account', { method: 'DELETE' });
      await logout();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete account.');
      setShowDeleteDialog(false);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            PORTAL / CUSTOMER · {user?.username}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {user?.fullName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PushToggle />
          <Link
            to="/appointments"
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? 'অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book Vet Visit'}</span>
          </Link>
          <Link
            to="/emergency"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <Siren className="h-3.5 w-3.5" />
            <span>{t('navEmergency')}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'নিবন্ধিত পোষা প্রাণী' : 'Registered Pets'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {pets.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'ডাক্তারের অ্যাপয়েন্টমেন্ট' : 'Vet Appointments'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-teal-700 dark:text-teal-400 tabular-nums">
            {appointments.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'শপ অর্ডার' : 'Shop Orders'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'জরুরি কেস' : 'Emergency Cases'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {emergencies.length}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Pets & Vaccination Registry */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'আমার পোষা প্রাণী ও টিকা' : 'My Pets & Vaccines'}
            </h2>
            <Syringe className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          </div>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading pets...</p>
          ) : pets.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {lang === 'bn' ? 'এখনও কোনো পোষা প্রাণী যোগ করা হয়নি।' : 'No pets registered yet.'}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pets.map((p) => {
                const badge = getVaccineBadge(p.nextVaccineDate);
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{p.name}</span>
                        <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {p.species}
                          {p.breed ? ` · ${p.breed}` : ''} · {p.age}
                          {p.weight ? ` · ${p.weight}` : ''}
                        </span>
                      </div>
                      {badge && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      )}
                    </div>
                    {editingPetId === p.id ? (
                      <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editBreed}
                            onChange={(e) => setEditBreed(e.target.value)}
                            placeholder="Breed (e.g. Golden Retriever)"
                            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                          <input
                            type="text"
                            value={editWeight}
                            onChange={(e) => setEditWeight(e.target.value)}
                            placeholder="Weight (e.g. 12 kg)"
                            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                        </div>
                        <input
                          type="text"
                          value={editVacNotes}
                          onChange={(e) => setEditVacNotes(e.target.value)}
                          placeholder="Vaccine notes (e.g. Rabies done)"
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={editMedNotes}
                          onChange={(e) => setEditMedNotes(e.target.value)}
                          placeholder="Medical / allergy notes"
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <input
                          type="date"
                          value={editVacDate}
                          onChange={(e) => setEditVacDate(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => savePetVaccine(p.id)}
                            className="rounded bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPetId(null)}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <p>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Vaccines:
                          </span>{' '}
                          {p.vaccinationNotes || 'No vaccine notes recorded'}
                        </p>
                        {p.medicalNotes && (
                          <p>
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              Medical:
                            </span>{' '}
                            {p.medicalNotes}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => enableVaccinePushReminder(p)}
                            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            <BellRing className="h-3 w-3" />
                            <span>{lang === 'bn' ? 'রিমাইন্ডার চালু করুন' : 'Push Reminder'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditVaccine(p)}
                            className="font-semibold text-slate-700 hover:underline dark:text-slate-300"
                          >
                            {lang === 'bn' ? 'হেলথ কার্ড আপডেট' : 'Edit Health Card'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleAddPet}
            className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'bn' ? 'নতুন পোষা প্রাণী যোগ করুন' : 'Add Digital Pet Health Card'}
            </p>
            <input
              type="text"
              required
              value={petName}
              onChange={(e) => setPetName(e.target.value)}
              placeholder={lang === 'bn' ? 'পোষা প্রাণীর নাম' : 'Pet name'}
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={petSpecies}
                onChange={(e) => setPetSpecies(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Bird">Bird</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="text"
                value={petBreed}
                onChange={(e) => setPetBreed(e.target.value)}
                placeholder="Breed (optional)"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={petAge}
                onChange={(e) => setPetAge(e.target.value)}
                placeholder="Age (e.g. 2 yrs)"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                value={petWeight}
                onChange={(e) => setPetWeight(e.target.value)}
                placeholder="Weight (e.g. 8 kg)"
                className={INPUT_CLASS}
              />
            </div>
            <input
              type="text"
              value={vaccinationNotes}
              onChange={(e) => setVaccinationNotes(e.target.value)}
              placeholder="Vaccination status (optional)"
              className={INPUT_CLASS}
            />
            <input
              type="text"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Medical / allergy notes (optional)"
              className={INPUT_CLASS}
            />
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Next Vaccine Due Date (optional)
              </label>
              <input
                type="date"
                value={nextVaccineDate}
                onChange={(e) => setNextVaccineDate(e.target.value)}
                className={`${INPUT_CLASS} mt-1 font-mono`}
              />
            </div>
            <button
              type="submit"
              disabled={addingPet}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{addingPet ? 'Saving...' : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Pet'}</span>
            </button>
          </form>
        </section>

        {/* Appointments, Orders & Emergency History */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'নির্ধারিত অ্যাপয়েন্টমেন্ট' : 'Scheduled Vet Appointments'}
              </h2>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'নতুন বুকিং' : 'Book New'}</span>
              </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-4">Pet & Visit</th>
                    <th className="py-2 pr-4">Schedule</th>
                    <th className="py-2 pr-4">Doctor</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        No appointments scheduled yet.
                      </td>
                    </tr>
                  ) : (
                    appointments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                          {a.petName} · {a.visitType}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {a.appointmentDate} · {a.timeSlot}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{a.doctorName}</td>
                        <td className="py-2.5 pr-4 font-medium text-teal-700 dark:text-teal-400">{a.status}</td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => setReceiptData({ type: 'appointment', item: a })}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Receipt</span>
                            </button>
                            {a.status === 'Scheduled' && (
                              <button
                                type="button"
                                onClick={() => cancelAppointment(a.id)}
                                className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'সাম্প্রতিক শপ অর্ডার' : 'Recent Shop Orders'}
              </h2>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'শপ খুলুন' : 'Open Shop'}</span>
              </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-4">Ref</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        No shop orders yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {o.transactionId}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{o.paymentMethod}</td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{o.status}</td>
                        <td className="py-2.5 pr-4 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {o.totalAmount.toLocaleString()} BDT
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setReceiptData({ type: 'order', item: o })}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Receipt</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'জরুরি রেসকিউ কেসসমূহ' : 'Emergency Rescue Cases'}
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-4">Case</th>
                    <th className="py-2 pr-4">Location</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {emergencies.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        No emergency cases linked to your account.
                      </td>
                    </tr>
                  ) : (
                    emergencies.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          #{c.id} · {c.category}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                          {c.area} · {c.location}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-teal-700 dark:text-teal-400">{c.status}</td>
                        <td className="py-2.5 text-right">
                          <Link
                            to={`/track?id=${c.id}`}
                            className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            {t('navTrack')}
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* Account Settings / Google Play Mandatory Account Deletion */}
      <section className="mt-8 rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/60 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'অ্যাকাউন্ট মুছে ফেলুন' : 'Account Settings & Deletion'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {lang === 'bn'
                ? 'স্থায়ীভাবে আপনার অ্যাকাউন্ট, পোষা প্রাণীর প্রোফাইল এবং অ্যাপয়েন্টমেন্ট তথ্য মুছে ফেলুন।'
                : 'Permanently delete your account, registered pet profiles, and personal appointment data.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setShowDeleteDialog(true);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? 'অ্যাকাউন্ট মুছুন' : 'Delete Account'}</span>
          </button>
        </div>
      </section>

      {showDeleteDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="delete-account-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  {lang === 'bn' ? 'অ্যাকাউন্ট স্থায়ীভাবে মুছবেন?' : 'Permanently Delete Account?'}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  This action cannot be undone. Your profile, pet records, scheduled appointments,
                  and notification subscriptions will be permanently removed.
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="confirm-delete-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Type <span className="font-mono text-red-700 dark:text-red-400">DELETE</span> to
                confirm
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className={`${INPUT_CLASS} mt-1.5 font-mono`}
              />
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteDialog(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={handleDeleteAccount}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingAccount ? 'Deleting...' : 'Delete My Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {receiptData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
                Pets Care Hospital BD · Official Receipt
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {receiptData.type === 'order'
                  ? `Order Receipt · ${receiptData.item.transactionId}`
                  : `Appointment Slip · #${receiptData.item.id}`}
              </h3>
            </div>

            {receiptData.type === 'order' ? (
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Customer</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{user?.fullName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Transaction Ref</dt>
                  <dd className="font-mono text-xs text-slate-900 dark:text-slate-100">
                    {receiptData.item.transactionId}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Payment Method</dt>
                  <dd className="text-slate-900 dark:text-slate-100">
                    {receiptData.item.paymentMethod}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                  <dd className="font-semibold text-teal-700 dark:text-teal-400">
                    {receiptData.item.status}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 dark:border-slate-800">
                  <dt className="font-bold text-slate-900 dark:text-slate-100">Total Amount</dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {receiptData.item.totalAmount.toLocaleString()} BDT
                  </dd>
                </div>
              </dl>
            ) : (
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Pet &amp; Species</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {receiptData.item.petName} ({receiptData.item.species})
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Visit Type</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{receiptData.item.visitType}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Veterinarian</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{receiptData.item.doctorName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Schedule</dt>
                  <dd className="font-mono text-xs text-slate-900 dark:text-slate-100">
                    {receiptData.item.appointmentDate} · {receiptData.item.timeSlot}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                  <dd className="font-semibold text-teal-700 dark:text-teal-400">
                    {receiptData.item.status}
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-6 flex justify-end gap-2.5 print:hidden">
              <button
                type="button"
                onClick={() => setReceiptData(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
