import React, { useState, useEffect } from 'react';
import { User, EventItem, ScreenType, ActivationType } from '../types';
import { generateEventId, fetchActivationTypes } from '../api';
import { ChevronLeft, Sparkles, Send, CheckCircle2 } from 'lucide-react';

interface PlanFormModalProps {
  currentUser: User;
  events?: EventItem[];
  nextId?: string;
  onNavigate: (screen: ScreenType) => void;
  onSubmit: (formData: any) => Promise<boolean>;
  onToast: (msg: string) => void;
}

export const PlanFormModal: React.FC<PlanFormModalProps> = ({
  currentUser,
  events = [],
  nextId,
  onNavigate,
  onSubmit,
  onToast
}) => {
  const getTodayLocalStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [type, setType] = useState('POP UP STORE REGULER');
  const [activationTypes, setActivationTypes] = useState<ActivationType[]>([]);
  const [title, setTitle] = useState('CREATIVE GENERATION YOSDA CUP DAY-2');
  const [location, setLocation] = useState('Plaza Balikpapan');
  const [date, setDate] = useState<string>(() => getTodayLocalStr());
  const [time, setTime] = useState('14.00 – Selesai');
  const [sdm, setSdm] = useState(currentUser.name || 'Nabila');
  const [qty, setQty] = useState(30);
  const [rev, setRev] = useState('1.620.000');
  const [notes, setNotes] = useState('—');
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchActivationTypes().then(types => {
      const active = types.filter(t => t.isActive);
      setActivationTypes(active);
      if (active.length > 0 && !active.some(t => t.name === type)) {
        setType(active[0].name);
      }
    });
  }, []);

  // Auto-calculated activation ID with format [KODE][YY][MM]-[00X], e.g. BPP2612-001
  const [autoId, setAutoId] = useState<string>(() =>
    generateEventId(currentUser.outletId || 'BPP', date, events)
  );

  useEffect(() => {
    setAutoId(generateEventId(currentUser.outletId || 'BPP', date, events));
  }, [date, currentUser.outletId, events]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      id: autoId,
      type,
      title,
      location,
      date,
      time,
      sdm: sdm.split(',').map(s => s.trim()),
      targetQty: Number(qty) || 30,
      targetRevenue: parseInt(rev.replace(/[^0-9]/g, ''), 10) || 1620000,
      notes
    };

    const success = await onSubmit(payload);
    setSubmitting(false);

    if (success) {
      setShowSuccess(true);
      onToast(`Rencana ${autoId} tersimpan & terkirim ke pusat`);
      setTimeout(() => {
        onNavigate('s-rencana');
      }, 1400);
    }
  };

  return (
    <section className="screen active" id="s-buat">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-home')} title="Batal / Kembali">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>Buat Rencana Aktivasi</h3>
      </div>

      <div className={`success ${showSuccess ? 'show' : ''}`} id="formOk">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} strokeWidth={2.2} />
          <span>Rencana berhasil dibuat dengan ID <b>{autoId}</b> &amp; tersimpan di pusat.</span>
        </div>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <div className="frow">
          <div className="field">
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={13} color="#B8892D" /> ID Aktivasi (Otomatis)
            </label>
            <input 
              value={autoId} 
              readOnly 
              style={{ 
                fontWeight: 700, 
                color: '#4F5B2A', 
                background: '#FAF6EE', 
                borderColor: '#D8C9A8',
                letterSpacing: '0.03em' 
              }} 
            />
          </div>
          <div className="field">
            <label>Outlet</label>
            <input value={currentUser.outletName.replace('Amanda Brownies ', '').toUpperCase()} readOnly style={{ background: '#F8FAFC' }} />
          </div>
        </div>

        <div className="field">
          <label>Jenis Aktivasi</label>
          <select 
            value={type} 
            onChange={e => setType(e.target.value)}
          >
            {activationTypes.length > 0 ? (
              activationTypes.map(t => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))
            ) : (
              <>
                <option value="POP UP STORE REGULER">POP UP STORE REGULER</option>
                <option value="MOBILE STORE">MOBILE STORE</option>
                <option value="POP UP STORE CONCERT">POP UP STORE CONCERT</option>
                <option value="GOES TO SCHOOL PERIODE 1">GOES TO SCHOOL PERIODE 1</option>
                <option value="GOES TO SCHOOL PERIODE 2">GOES TO SCHOOL PERIODE 2</option>
              </>
            )}
          </select>
        </div>

        <div className="field">
          <label>Nama Kegiatan</label>
          <input 
            placeholder="cth. CREATIVE GENERATION YOSDA CUP DAY-2" 
            value={title} 
            onChange={e => setTitle(e.target.value)}
            required 
          />
        </div>

        <div className="field">
          <label>Lokasi Acara</label>
          <input 
            value={location} 
            onChange={e => setLocation(e.target.value)}
            required 
          />
        </div>

        <div className="frow">
          <div className="field">
            <label>Tanggal Pelaksanaan</label>
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)}
              required 
            />
          </div>
          <div className="field">
            <label>Jam Kegiatan</label>
            <input 
              value={time} 
              onChange={e => setTime(e.target.value)}
              required 
            />
          </div>
        </div>

        <div className="field">
          <label>SDM Bertugas</label>
          <input 
            placeholder="Nama petugas (cth. Nabila, Fikri)" 
            value={sdm} 
            onChange={e => setSdm(e.target.value)}
            required 
          />
        </div>

        <div className="frow">
          <div className="field">
            <label>Target Penjualan (Box)</label>
            <input 
              type="number" 
              value={qty} 
              onChange={e => {
                const val = Number(e.target.value);
                setQty(val);
                setRev((val * 54000).toLocaleString('id-ID'));
              }}
              required 
            />
          </div>
          <div className="field">
            <label>Target Revenue (Rp)</label>
            <input 
              value={rev} 
              onChange={e => setRev(e.target.value)}
              required 
            />
          </div>
        </div>

        <div className="field">
          <label>Keterangan Tambahan</label>
          <textarea 
            rows={2} 
            value={notes} 
            onChange={e => setNotes(e.target.value)}
            placeholder="Kebutuhan khusus atau catatan lapangan"
          />
        </div>

        <button 
          type="submit" 
          className="cta" 
          disabled={submitting}
          style={{ width: '100%', margin: '18px 0 6px', opacity: submitting ? 0.7 : 1 }}
        >
          <Send size={16} strokeWidth={2.2} />
          {submitting ? 'Menyimpan...' : 'Kirim & Simpan Rencana Aktivasi'}
        </button>
      </form>
    </section>
  );
};
