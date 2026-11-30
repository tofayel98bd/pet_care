import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, LogOut, Plus, ShoppingBag, Siren, Syringe } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { PushToggle } from '../components/PushToggle';

interface ClientPet {
  id: number;
  name: string;
  species: string;
  age: string;
  vaccinationNotes?: string;
  nextVaccineDate?: string;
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
  const [petAge, setPetAge] = useState('');
  const [vaccinationNotes, setVaccinationNotes] = useState('');
  const [nextVaccineDate, setNextVaccineDate] = useState('');
  const [addingPet, setAddingPet] = useState(false);

  const [editingPetId, setEditingPetId] = useState<number | null>(null);
  const [editVacNotes, setEditVacNotes] = useState('');
  const [editVacDate, setEditVacDate] = useState('');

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
          age: petAge || '1 year',
          vaccinationNotes,
          nextVaccineDate,
        }),
      });
      setPetName('');
      setPetAge('');
      setVaccinationNotes('');
      setNextVaccineDate('');
      setNotice('Pet profile saved.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save pet profile.');
    } finally {
      setAddingPet(false);
    }
  };

  const startEditVaccine = (pet: ClientPet) => {
    setEditingPetId(pet.id);
    setEditVacNotes(pet.vaccinationNotes || '');
    setEditVacDate(pet.nextVaccineDate || '');
  };

  const savePetVaccine = async (id: number) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/client/pets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          vaccinationNotes: editVacNotes,
          nextVaccineDate: editVacDate,
        }),
      });
      setEditingPetId(null);
      setNotice('Vaccination record updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update vaccination record.');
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
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {pets.map((p) => (
                <li key={p.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {p.species} · {p.age}
                    </span>
                  </div>
                  {editingPetId === p.id ? (
                    <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                      <input
                        type="text"
                        value={editVacNotes}
                        onChange={(e) => setEditVacNotes(e.target.value)}
                        placeholder="Vaccine notes (e.g. Rabies done)"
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
                    <div className="mt-1 flex items-start justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <div>
                        <p>{p.vaccinationNotes || 'No vaccine notes recorded'}</p>
                        {p.nextVaccineDate && (
                          <p className="mt-0.5 font-mono text-teal-700 dark:text-teal-400 tabular-nums">
                            Next due: {p.nextVaccineDate}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => startEditVaccine(p)}
                        className="shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-400"
                      >
                        {lang === 'bn' ? 'আপডেট' : 'Update'}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={handleAddPet}
            className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'bn' ? 'নতুন পোষা প্রাণী যোগ করুন' : 'Add a Pet Profile'}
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
                value={petAge}
                onChange={(e) => setPetAge(e.target.value)}
                placeholder="Age (e.g. 2 yrs)"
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
                          {a.status === 'Scheduled' ? (
                            <button
                              type="button"
                              onClick={() => cancelAppointment(a.id)}
                              className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="font-mono text-xs text-slate-400">—</span>
                          )}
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
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500 dark:text-slate-400">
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
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {o.totalAmount.toLocaleString()} BDT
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
    </div>
  );
}
