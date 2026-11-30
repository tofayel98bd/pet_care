import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'orders'
  | 'inventory'
  | 'staff'
  | 'adoption'
  | 'settings';

interface Stats {
  users: number;
  doctors: number;
  rescuers: number;
  recovered: number;
  donations: number;
  orders: number;
  activeEmergencies: number;
}

interface TreatmentRow {
  id: number;
  appId: number;
  applicant: string;
  animal: string;
  description?: string;
  location?: string;
  image?: string;
  doctor: string;
  status: string;
  updated: string;
}

interface AppointmentRow {
  id: number;
  petName: string;
  species: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  visitType: string;
  notes: string;
  status: string;
}

interface OrderRow {
  id: number;
  customerName: string;
  phone: string;
  location: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
}

interface ProductRow {
  id: number;
  name: string;
  category: string;
  description?: string;
  price: number;
  quantity: number;
}

interface DoctorRow {
  id: number;
  fullName: string;
  username: string;
  specialty: string;
  phone: string;
  location: string;
}

interface RescueRow {
  id: number;
  fullName: string;
  username: string;
  phone: string;
  location: string;
  status: string;
}

interface AdoptionReqRow {
  id: number;
  petName: string;
  applicant: string;
  phone: string;
  reason: string;
  status: string;
}

interface DonationRow {
  id: number;
  donorName: string;
  amount: number;
  purpose: string;
  status: string;
  transactionId: string;
}

const INPUT_CLASS =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();
  const isEmployeeOnly = user?.role === 'EMPLOYEE';

  const [tab, setTab] = useState<AdminTab>(() => (isEmployeeOnly ? 'orders' : 'overview'));
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<Stats | null>(null);
  const [treatments, setTreatments] = useState<TreatmentRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [rescues, setRescues] = useState<RescueRow[]>([]);
  const [adoptionReqs, setAdoptionReqs] = useState<AdoptionReqRow[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);

  const [editingProdId, setEditingProdId] = useState<number | null>(null);
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdQty, setEditProdQty] = useState('');

  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Food',
    price: '',
    quantity: '25',
    description: '',
  });
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    username: '',
    password: '',
    specialty: 'General Vet',
    phone: '',
    location: 'Dhaka',
  });
  const [newRescue, setNewRescue] = useState({
    name: '',
    username: '',
    password: '',
    phone: '',
    location: 'Dhaka',
  });
  const [paymentSettings, setPaymentSettings] = useState({
    storeId: '',
    storePassword: '',
    isLive: false,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isEmployeeOnly) {
        const empOrders = await apiFetch<OrderRow[]>('/api/employee/orders/list');
        setOrders(empOrders);
        return;
      }

      const [s, tr, a, o, p, d, r, ar, don, ps] = await Promise.all([
        apiFetch<Stats>('/api/admin/stats'),
        apiFetch<TreatmentRow[]>('/api/admin/treatments/list'),
        apiFetch<AppointmentRow[]>('/api/appointments'),
        apiFetch<OrderRow[]>('/api/admin/orders'),
        apiFetch<ProductRow[]>('/api/shop/products'),
        apiFetch<DoctorRow[]>('/api/admin/doctor'),
        apiFetch<RescueRow[]>('/api/admin/rescue_list'),
        apiFetch<AdoptionReqRow[]>('/api/admin/adoption/requests'),
        apiFetch<DonationRow[]>('/api/donation/list'),
        apiFetch<{ storeId: string; isLive: boolean }>('/api/payment/settings'),
      ]);
      setStats(s);
      setTreatments(tr);
      setAppointments(a);
      setOrders(o);
      setProducts(p);
      setDoctors(d);
      setRescues(r);
      setAdoptionReqs(ar);
      setDonations(don);
      setPaymentSettings((prev) => ({ ...prev, storeId: ps.storeId, isLive: ps.isLive }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hospital operations data.');
    } finally {
      setLoading(false);
    }
  }, [isEmployeeOnly]);

  useEffect(() => {
    if (isEmployeeOnly) setTab('orders');
    loadAll();
  }, [isEmployeeOnly, loadAll]);

  const moveToAdoption = async (treatmentId: number) => {
    setError(null);
    try {
      await apiFetch('/api/admin/adoption/move', {
        method: 'POST',
        body: JSON.stringify({ treatmentId }),
      });
      setNotice(`Recovered animal from treatment #${treatmentId} moved to Adoption Center.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to move pet to adoption.');
    }
  };

  const updateAppointmentStatus = async (
    id: number,
    status: 'Confirmed' | 'Completed' | 'Cancelled',
  ) => {
    setError(null);
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Appointment #${id} marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update appointment.');
    }
  };

  const updateOrder = async (orderId: number, action: 'approve' | 'reject' | 'deliver') => {
    setError(null);
    try {
      if (action === 'approve') {
        await apiFetch(`/api/admin/orders/${orderId}/approve`, { method: 'POST' });
      } else if (action === 'reject') {
        await apiFetch(`/api/admin/orders/${orderId}/reject`, { method: 'POST' });
      } else {
        await apiFetch('/api/admin/update_order', {
          method: 'POST',
          body: JSON.stringify({ orderId, status: 'Delivered' }),
        });
      }
      setNotice(`Order #${orderId} updated.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/admin/add_product', {
        method: 'POST',
        body: JSON.stringify(newProduct),
      });
      setNewProduct({ name: '', category: 'Food', price: '', quantity: '25', description: '' });
      setNotice('Product added to shop catalog.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add product.');
    }
  };

  const startEditProduct = (p: ProductRow) => {
    setEditingProdId(p.id);
    setEditProdPrice(String(p.price));
    setEditProdQty(String(p.quantity));
  };

  const saveEditProduct = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          price: Number(editProdPrice),
          quantity: Number(editProdQty),
        }),
      });
      setEditingProdId(null);
      setNotice('Product price and stock updated.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update product.');
    }
  };

  const deleteProduct = async (id: number) => {
    setError(null);
    try {
      await apiFetch('/api/admin/delete_product', { method: 'POST', body: JSON.stringify({ id }) });
      setNotice('Product removed.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const addDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/admin/doctor', { method: 'POST', body: JSON.stringify(newDoctor) });
      setNewDoctor({
        name: '',
        username: '',
        password: '',
        specialty: 'General Vet',
        phone: '',
        location: 'Dhaka',
      });
      setNotice('Doctor account created.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add doctor.');
    }
  };

  const deleteDoctor = async (id: number) => {
    setError(null);
    try {
      await apiFetch('/api/admin/delete_doctor', { method: 'POST', body: JSON.stringify({ id }) });
      setNotice('Doctor removed.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete doctor.');
    }
  };

  const addRescue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/admin/add_rescue', { method: 'POST', body: JSON.stringify(newRescue) });
      setNewRescue({ name: '', username: '', password: '', phone: '', location: 'Dhaka' });
      setNotice('Rescue unit created.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add rescue unit.');
    }
  };

  const deleteRescue = async (id: number) => {
    setError(null);
    try {
      await apiFetch('/api/admin/delete_rescue', { method: 'POST', body: JSON.stringify({ id }) });
      setNotice('Rescue unit removed.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete rescue unit.');
    }
  };

  const decideAdoption = async (requestId: number, status: 'Approved' | 'Rejected') => {
    setError(null);
    try {
      await apiFetch('/api/admin/adoption/decide', {
        method: 'POST',
        body: JSON.stringify({ requestId, status }),
      });
      setNotice(`Adoption request #${requestId} marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update adoption request.');
    }
  };

  const savePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/payment/settings', {
        method: 'POST',
        body: JSON.stringify(paymentSettings),
      });
      setPaymentSettings((p) => ({ ...p, storePassword: '' }));
      setNotice('Payment gateway settings updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update payment settings.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SIDEBAR_TABS: Array<{ id: AdminTab; label: string }> = isEmployeeOnly
    ? [{ id: 'orders', label: lang === 'bn' ? `অর্ডার (${orders.length})` : `Orders (${orders.length})` }]
    : [
        { id: 'overview', label: lang === 'bn' ? 'চিকিৎসা ও কেস' : 'Treatments & Cases' },
        {
          id: 'appointments',
          label: lang === 'bn' ? `অ্যাপয়েন্টমেন্ট (${appointments.length})` : `Appointments (${appointments.length})`,
        },
        { id: 'orders', label: lang === 'bn' ? `অর্ডার (${orders.length})` : `Orders (${orders.length})` },
        {
          id: 'inventory',
          label: lang === 'bn' ? `শপ ইনভেন্টরি (${products.length})` : `Shop Inventory (${products.length})`,
        },
        { id: 'staff', label: lang === 'bn' ? 'ডাক্তার ও রেসকিউ' : 'Doctors & Rescue' },
        { id: 'adoption', label: lang === 'bn' ? 'দত্তক ও অনুদান' : 'Adoption & Donations' },
        { id: 'settings', label: lang === 'bn' ? 'পেমেন্ট সেটিংস' : 'Payment Settings' },
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            PORTAL / {isEmployeeOnly ? 'STAFF' : 'ADMIN'} · {user?.username}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isEmployeeOnly
              ? lang === 'bn' ? 'অর্ডার ফুলফিলমেন্ট ডেস্ক' : 'Order Fulfillment Desk'
              : lang === 'bn' ? 'হাসপাতাল অপারেশনস কনসোল' : 'Hospital Operations Console'}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t('refresh')}</span>
          </button>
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

      {/* KPI Strip (Admin only) */}
      {!isEmployeeOnly && stats && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Active Cases', value: stats.activeEmergencies, accent: 'text-red-700 dark:text-red-400' },
            { label: 'Recovered', value: stats.recovered, accent: 'text-emerald-700 dark:text-emerald-400' },
            { label: 'Doctors', value: stats.doctors, accent: 'text-slate-900 dark:text-slate-100' },
            { label: 'Rescue Units', value: stats.rescuers, accent: 'text-slate-900 dark:text-slate-100' },
            { label: 'Orders', value: stats.orders, accent: 'text-slate-900 dark:text-slate-100' },
            {
              label: 'Donations (BDT)',
              value: stats.donations.toLocaleString(),
              accent: 'text-teal-700 dark:text-teal-400',
            },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{m.label}</p>
              <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${m.accent}`}>
                {m.value}
              </p>
            </div>
          ))}
        </div>
      )}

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

      {/* Workspace Canvas: Sidebar + Main Viewport */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900 lg:flex-col">
            {SIDEBAR_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Loading hospital records...
            </div>
          ) : tab === 'overview' && !isEmployeeOnly ? (
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Emergency Treatments & Adoption Handoff
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="px-4 py-3">Case</th>
                    <th className="px-4 py-3">Applicant & Details</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {treatments.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {tr.image && (
                            <img
                              src={tr.image}
                              alt={`Case #${tr.appId}`}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 rounded border border-slate-200 object-cover dark:border-slate-700"
                            />
                          )}
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            #{tr.appId} · {tr.animal}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800 dark:text-slate-200">{tr.applicant}</p>
                        {tr.location && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">{tr.location}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{tr.doctor}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {tr.status}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {tr.status.toLowerCase() === 'completed' ? (
                          <button
                            type="button"
                            onClick={() => moveToAdoption(tr.id)}
                            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                          >
                            Move to Adoption
                          </button>
                        ) : (
                          <span className="font-mono text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : tab === 'appointments' && !isEmployeeOnly ? (
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Scheduled Clinic Appointments
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="px-4 py-3">Pet & Visit</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                        No scheduled appointments yet.
                      </td>
                    </tr>
                  ) : (
                    appointments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {a.petName} ({a.species})
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{a.visitType}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {a.appointmentDate} · {a.timeSlot}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{a.doctorName}</td>
                        <td className="px-4 py-3 font-medium text-teal-700 dark:text-teal-400">
                          {a.status}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            {a.status === 'Scheduled' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a.id, 'Confirmed')}
                                className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                              >
                                Confirm
                              </button>
                            )}
                            {a.status !== 'Completed' && a.status !== 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a.id, 'Completed')}
                                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                Complete
                              </button>
                            )}
                            {a.status !== 'Cancelled' && a.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a.id, 'Cancelled')}
                                className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/60"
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
            </section>
          ) : tab === 'orders' ? (
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Shop Orders Queue
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        #{o.id} · {o.paymentMethod}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{o.customerName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {o.phone} · {o.location}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {o.status}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {o.totalAmount.toLocaleString()} BDT
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateOrder(o.id, 'approve')}
                            className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                          >
                            Dispatch
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOrder(o.id, 'deliver')}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Delivered
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOrder(o.id, 'reject')}
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/60"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : tab === 'inventory' && !isEmployeeOnly ? (
            <div className="space-y-6">
              <form
                onSubmit={addProduct}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Add Product
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    placeholder="Product name"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className={`${INPUT_CLASS} sm:col-span-2`}
                  />
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className={INPUT_CLASS}
                  >
                    <option value="Food">Food</option>
                    <option value="Medicine">Medicine</option>
                    <option value="Accessory">Accessory</option>
                    <option value="Toys">Toys</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="Price (BDT)"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Short description"
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    className={`${INPUT_CLASS} sm:col-span-2`}
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Stock qty"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    Save Product
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {products.map((p) => {
                      const isEditing = editingProdId === p.id;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                            {p.name}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.category}</td>
                          <td className="px-4 py-3 text-right font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                value={editProdQty}
                                onChange={(e) => setEditProdQty(e.target.value)}
                                className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                              />
                            ) : (
                              p.quantity
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                min={1}
                                value={editProdPrice}
                                onChange={(e) => setEditProdPrice(e.target.value)}
                                className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                              />
                            ) : (
                              `${p.price.toLocaleString()} BDT`
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isEditing ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => saveEditProduct(p.id)}
                                  className="rounded bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingProdId(null)}
                                  className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditProduct(p)}
                                  className="rounded p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-400"
                                  aria-label={`Edit ${p.name}`}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProduct(p.id)}
                                  className="rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                                  aria-label={`Delete ${p.name}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'staff' && !isEmployeeOnly ? (
            <div className="space-y-6">
              {/* Doctors */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Veterinary Doctors
                </h2>
                <form onSubmit={addDoctor} className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={newDoctor.name}
                    onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Username"
                    value={newDoctor.username}
                    onChange={(e) => setNewDoctor({ ...newDoctor, username: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="password"
                    required
                    placeholder="Initial password"
                    value={newDoctor.password}
                    onChange={(e) => setNewDoctor({ ...newDoctor, password: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="Specialty (e.g. Dog, Cat)"
                    value={newDoctor.specialty}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialty: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={newDoctor.phone}
                    onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    Add Doctor
                  </button>
                </form>
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {doctors.map((d) => (
                    <div key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{d.fullName}</p>
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {d.username} · {d.specialty} · {d.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDoctor(d.id)}
                        className="rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        aria-label={`Remove ${d.fullName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rescue Units */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Rescue Units
                </h2>
                <form onSubmit={addRescue} className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Unit / rescuer name"
                    value={newRescue.name}
                    onChange={(e) => setNewRescue({ ...newRescue, name: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Username"
                    value={newRescue.username}
                    onChange={(e) => setNewRescue({ ...newRescue, username: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="password"
                    required
                    placeholder="Initial password"
                    value={newRescue.password}
                    onChange={(e) => setNewRescue({ ...newRescue, password: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    placeholder="District (e.g. Dhaka)"
                    value={newRescue.location}
                    onChange={(e) => setNewRescue({ ...newRescue, location: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={newRescue.phone}
                    onChange={(e) => setNewRescue({ ...newRescue, phone: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    Add Rescue Unit
                  </button>
                </form>
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {rescues.map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{r.fullName}</p>
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {r.username} · {r.location} · {r.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteRescue(r.id)}
                        className="rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        aria-label={`Remove ${r.fullName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : tab === 'adoption' && !isEmployeeOnly ? (
            <div className="space-y-6">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Adoption Applications
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <th className="px-4 py-3">Pet</th>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {adoptionReqs.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          {r.petName}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-900 dark:text-slate-100">{r.applicant}</p>
                          <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {r.phone}
                          </p>
                        </td>
                        <td className="max-w-xs px-4 py-3 text-slate-600 dark:text-slate-300">
                          {r.reason}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {r.status}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {r.status === 'Pending' ? (
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => decideAdoption(r.id, 'Approved')}
                                className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => decideAdoption(r.id, 'Rejected')}
                                className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/60"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono text-xs text-slate-400">Decided</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Verified Donations Ledger
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      <th className="px-4 py-3">Ref</th>
                      <th className="px-4 py-3">Donor</th>
                      <th className="px-4 py-3">Purpose</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {donations.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {d.transactionId}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {d.donorName}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{d.purpose}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                          {d.amount.toLocaleString()} BDT
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <form
              onSubmit={savePaymentSettings}
              className="max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                SSLCommerz Payment Gateway
              </h2>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Store ID
                </label>
                <input
                  type="text"
                  value={paymentSettings.storeId}
                  onChange={(e) =>
                    setPaymentSettings({ ...paymentSettings, storeId: e.target.value })
                  }
                  className={`${INPUT_CLASS} mt-1.5 w-full`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Update Store Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={paymentSettings.storePassword}
                  onChange={(e) =>
                    setPaymentSettings({ ...paymentSettings, storePassword: e.target.value })
                  }
                  className={`${INPUT_CLASS} mt-1.5 w-full`}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={paymentSettings.isLive}
                  onChange={(e) =>
                    setPaymentSettings({ ...paymentSettings, isLive: e.target.checked })
                  }
                />
                <span>Live Production Mode</span>
              </label>
              <button
                type="submit"
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                Save Gateway Configuration
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
