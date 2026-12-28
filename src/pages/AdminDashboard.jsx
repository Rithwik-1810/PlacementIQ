import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchCollegeTpos, addCollegeTpo, updateCollegeTpoStatus, deleteCollegeTpo } from '../services/apiService';
import {
  ShieldAlert, School, Users, CheckCircle2, XCircle, Plus,
  Trash2, Building2, ExternalLink, KeyRound, Search, Sparkles,
  ArrowRight, ShieldCheck, Mail, AlertTriangle, X
} from 'lucide-react';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, setCollegeScope } = useAuth();

  const [tpos, setTpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'PENDING_APPROVAL'
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState(null);

  // New TPO form state
  const [newTpo, setNewTpo] = useState({
    college: '',
    campusCode: '',
    coordinatorName: '',
    email: '',
    password: '',
    studentCount: 1200,
  });

  const showToast = (msg) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchCollegeTpos();
      setTpos(data);
    } catch (err) {
      showToast(err?.message || 'Failed to load colleges');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (tpoId, newStatus) => {
    await updateCollegeTpoStatus(tpoId, newStatus);
    await loadData();
    showToast(`TPO status updated to ${newStatus}`);
  };

  const handleDelete = async (tpoId, collegeName) => {
    if (window.confirm(`Are you sure you want to remove the TPO coordinator account for ${collegeName}?`)) {
      await deleteCollegeTpo(tpoId);
      await loadData();
      showToast(`Removed TPO coordinator for ${collegeName}`);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newTpo.college || !newTpo.email || !newTpo.coordinatorName) {
      alert('Please fill out all required fields');
      return;
    }
    await addCollegeTpo(newTpo);
    setShowAddModal(false);
    setNewTpo({
      college: '',
      campusCode: '',
      coordinatorName: '',
      email: '',
      password: 'password123',
      studentCount: 1200,
    });
    await loadData();
    showToast(`Successfully onboarded TPO for ${newTpo.college}`);
  };

  const handleImpersonateCollege = (college) => {
    setCollegeScope(college);
    navigate('/college-portal');
  };

  const filteredTpos = tpos.filter(item => {
    const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
    const matchesSearch = item.college?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.coordinatorName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.email?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const activeCount = tpos.filter(t => t.status === 'ACTIVE').length;
  const pendingCount = tpos.filter(t => t.status === 'PENDING_APPROVAL').length;
  const totalDrives = tpos.reduce((acc, t) => acc + (t.onCampusDrives || 0), 0);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Toast Feedback */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral text-neutral-content px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-body border border-base-300 animate-fade-in">
          <CheckCircle2 size={16} className="text-success" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* ── Admin Header ── */}
      <div className="bg-base-100/80 border border-base-content/10 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl relative overflow-hidden animate-fade-in">
        <div className="absolute top-0 right-0 w-80 h-80 bg-error/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-base-300">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="badge badge-sm badge-error text-error-content font-heading font-bold text-[10px] uppercase tracking-wider py-2 px-2.5">
                Master Super Admin Console
              </span>
              <span className="badge badge-sm badge-outline font-mono-piq text-[10px]">
                Parent Authority to All TPOs
              </span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-tight">
              Institutional Governance
            </h1>
            <p className="font-body text-xs sm:text-sm text-base-content/65 mt-1">
              Onboard and manage College Training & Placement Officers (TPOs) across all affiliated universities.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="btn btn-primary btn-sm rounded-xl font-heading text-xs px-4 gap-1.5 shadow-glow"
            >
              <Plus size={14} /> Onboard New College TPO
            </button>
          </div>
        </div>

        {/* High Level KPI Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-1">
            <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
              Affiliated Colleges
            </p>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-base-content">
              {tpos.length}
            </p>
            <p className="font-body text-[11px] text-base-content/50">Partner institutions</p>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-1">
            <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
              Active TPO Coordinators
            </p>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-success">
              {activeCount}
            </p>
            <p className="font-body text-[11px] text-success/80">Authorized placement cells</p>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-1">
            <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
              Pending Approval
            </p>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-warning">
              {pendingCount}
            </p>
            <p className="font-body text-[11px] text-warning/80">Awaiting Super Admin review</p>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-1">
            <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
              Campus Drives Audited
            </p>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-primary">
              {totalDrives}
            </p>
            <p className="font-body text-[11px] text-primary/80">TPO verified drives</p>
          </div>
        </div>
      </div>

      {/* ── Parent-Child Governance Hierarchy Architecture ── */}
      <div className="bg-base-100 border border-base-300 rounded-3xl p-5 sm:p-6 shadow-card">
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert size={16} className="text-error" />
          <h2 className="font-heading font-bold text-sm sm:text-base text-base-content">
            Central Placement Administration · Overseeing All College Placement Cells
          </h2>
        </div>
        <p className="text-xs font-body text-base-content/65 mb-4 leading-relaxed">
          Universities and colleges that request an institutional account on PlacementIQ are managed here by the Central Admin. You can review college applications, approve official accounts, activate college portals, or disable unauthorized access.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Level 1: Central Super Admin */}
          <div className="p-4 rounded-2xl bg-error/10 border border-error/25 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="badge badge-error text-white font-heading font-bold text-[10px] uppercase">
                Central Admin
              </span>
              <ShieldAlert size={16} className="text-error" />
            </div>
            <div>
              <p className="font-heading font-bold text-sm text-base-content">
                Platform Administrator
              </p>
              <p className="text-[11px] font-mono-piq text-base-content/60">admin@placementiq.com</p>
              <p className="text-xs font-body text-base-content/70 mt-1">
                Oversees onboarding, approves pending college placement cells, and keeps campus records secure.
              </p>
            </div>
          </div>

          {/* Level 2: College Placement Cells */}
          <div className="p-4 rounded-2xl bg-secondary/10 border border-secondary/25 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="badge badge-secondary font-heading font-bold text-[10px] uppercase">
                College Placement Cells
              </span>
              <School size={16} className="text-secondary" />
            </div>
            <div>
              <p className="font-heading font-bold text-sm text-base-content">
                Approved College Officers
              </p>
              <p className="text-[11px] font-mono-piq text-base-content/60">{tpos.length} College Accounts</p>
              <p className="text-xs font-body text-base-content/70 mt-1">
                CVR College, IIT Hyderabad, BITS Pilani, CBIT, VNR VJIET… Each manages strictly their own campus.
              </p>
            </div>
          </div>

          {/* Level 3: College Exclusive Data */}
          <div className="p-4 rounded-2xl bg-primary/10 border border-primary/25 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="badge badge-primary font-heading font-bold text-[10px] uppercase">
                College Students & Drives
              </span>
              <Users size={16} className="text-primary" />
            </div>
            <div>
              <p className="font-heading font-bold text-sm text-base-content">
                Campus Placement Drives
              </p>
              <p className="text-[11px] font-mono-piq text-base-content/60">On-Campus & Off-Campus Drives</p>
              <p className="text-xs font-body text-base-content/70 mt-1">
                Campus privacy: Each college placement cell only manages drives and student records belonging to their own college.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── TPO Management Section ── */}
      <div className="bg-base-100 border border-base-300 rounded-3xl shadow-card overflow-hidden">
        {/* Table controls */}
        <div className="p-5 px-6 border-b border-base-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'ALL', label: `All Colleges (${tpos.length})` },
              { id: 'ACTIVE', label: `Active (${activeCount})` },
              { id: 'PENDING_APPROVAL', label: `Pending Approval (${pendingCount})` },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`btn btn-xs rounded-xl font-heading text-xs ${
                  filterStatus === tab.id ? 'btn-primary' : 'btn-ghost'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
            <input
              type="text"
              placeholder="Search college, coordinator…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs font-body"
            />
          </div>
        </div>

        {/* TPO List Table */}
        <div className="overflow-x-auto">
          <table className="table table-sm w-full">
            <thead>
              <tr className="border-b border-base-300 text-base-content/60 font-heading text-xs uppercase">
                <th className="py-3.5 px-6">College / Institution</th>
                <th>Coordinator & Official Email</th>
                <th>Campus Drives</th>
                <th>Status</th>
                <th className="text-right px-6">Super Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-300">
              {filteredTpos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-base-content/50 font-body">
                    No College TPO accounts match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredTpos.map((tpo) => (
                  <tr key={tpo.id} className="hover:bg-base-200/40 transition-colors">
                    {/* College & Code */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <School size={18} />
                        </div>
                        <div>
                          <p className="font-heading font-bold text-sm text-base-content">
                            {tpo.college}
                          </p>
                          <span className="font-mono-piq text-[10px] text-base-content/50">
                            {tpo.campusCode || 'CAMPUS-AFF-01'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Coordinator info */}
                    <td>
                      <div>
                        <p className="font-heading font-semibold text-xs text-base-content">
                          {tpo.coordinatorName}
                        </p>
                        <p className="font-body text-xs text-base-content/50 flex items-center gap-1 mt-0.5">
                          <Mail size={11} className="text-primary/70" />
                          <span>{tpo.email}</span>
                        </p>
                      </div>
                    </td>

                    {/* Drives & Students */}
                    <td>
                      <div className="font-mono-piq text-xs">
                        <span className="font-bold text-base-content">{tpo.onCampusDrives || 0} Drives</span>
                        <span className="block text-[10px] text-base-content/50">
                          {tpo.verifiedOffers || 0} verified offers
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td>
                      {tpo.status === 'ACTIVE' ? (
                        <span className="badge badge-sm badge-success font-heading font-semibold text-[10px] gap-1">
                          <CheckCircle2 size={11} /> Active
                        </span>
                      ) : (
                        <span className="badge badge-sm badge-warning font-heading font-semibold text-[10px] gap-1 animate-pulse">
                          <AlertTriangle size={11} /> Pending Review
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="text-right px-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {tpo.status === 'PENDING_APPROVAL' ? (
                          <button
                            onClick={() => handleStatusChange(tpo.id, 'ACTIVE')}
                            className="btn btn-xs btn-success text-white rounded-lg font-heading text-[11px]"
                            title="Approve TPO account"
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(tpo.id, 'PENDING_APPROVAL')}
                            className="btn btn-xs btn-ghost text-warning rounded-lg font-heading text-[11px]"
                            title="Suspend TPO account"
                          >
                            Suspend
                          </button>
                        )}

                        <button
                          onClick={() => handleImpersonateCollege(tpo.college)}
                          className="btn btn-xs btn-outline btn-primary rounded-lg font-heading text-[11px] gap-1"
                          title="Open this college's portal"
                        >
                          View Portal <ExternalLink size={10} />
                        </button>

                        <button
                          onClick={() => handleDelete(tpo.id, tpo.college)}
                          className="btn btn-xs btn-ghost text-error btn-circle"
                          title="Delete TPO account"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Onboard New College TPO Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-base-100 border border-base-300 rounded-3xl shadow-2xl p-6 sm:p-8 overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-base-300">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base text-base-content">
                    Onboard College Placement Cell (TPO)
                  </h3>
                  <p className="text-xs text-base-content/50 font-body">
                    Create authorized TPO credentials for a college
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="btn btn-ghost btn-xs btn-circle"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  College / University Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Osmania University College of Engineering"
                  value={newTpo.college}
                  onChange={(e) => setNewTpo({ ...newTpo, college: e.target.value })}
                  className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                    Campus Affiliation Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. OUCE-HYD-06"
                    value={newTpo.campusCode}
                    onChange={(e) => setNewTpo({ ...newTpo, campusCode: e.target.value })}
                    className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                  />
                </div>

                <div>
                  <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                    Coordinator Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Dr. P. Ramachander"
                    value={newTpo.coordinatorName}
                    onChange={(e) => setNewTpo({ ...newTpo, coordinatorName: e.target.value })}
                    className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Official Institutional Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="tpo@uceou.edu"
                  value={newTpo.email}
                  onChange={(e) => setNewTpo({ ...newTpo, email: e.target.value })}
                  className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Initial Coordinator Password
                </label>
                <input
                  type="text"
                  required
                  value={newTpo.password}
                  onChange={(e) => setNewTpo({ ...newTpo, password: e.target.value })}
                  className="input input-sm input-bordered w-full rounded-xl text-xs font-mono-piq"
                />
              </div>

              <div className="p-3 rounded-2xl bg-base-200/60 border border-base-300 text-[11px] text-base-content/70 space-y-1 font-body">
                <p className="font-heading font-semibold text-base-content flex items-center gap-1">
                  <ShieldCheck size={13} className="text-primary" /> Authority Delegation
                </p>
                <p>
                  As Super Admin, creating this account grants the institution full rights to view only their college's segregated placement round logs, and approve on-campus interview experiences.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn btn-ghost btn-sm rounded-xl font-heading text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm rounded-xl font-heading text-xs px-5 shadow-glow"
                >
                  Confirm & Onboard TPO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
