import { PageHeader, SectionHeading } from '@/components/ui';
import { Sprout, Target, HeartHandshake, Mail, Phone, MapPin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SuccessNote } from '@/components/ui';
import { useLanguage } from '@/lib/i18n';

export function About() {
  const { t } = useLanguage();

  return (
    <div>
      <PageHeader title={`About ${t('brandName')}`} subtitle={t('brandTaglineLong')} />
      <div className="container-page py-12 max-w-4xl">
        <SectionHeading translatable title="Our Purpose" />
        <div className="space-y-4 text-muted leading-relaxed">
          <p>
            <span className="notranslate" translate="no">{t('brandName')}</span> is a crop disease and problem reporting portal built for Indian farmers. It brings
            weather information, soil knowledge, seasonal crop guidance, fertilizer know-how, a disease
            library and expert consultation together in one simple, mobile-friendly place.
          </p>
          <p>
            Farmers often make costly decisions with incomplete information - what to sow, when to spray,
            which fertilizer to use. <span className="notranslate" translate="no">{t('brandName')}</span> closes that gap with clear, region-aware guidance and a
            direct channel to agricultural experts when a problem strikes the field.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-5 mt-10">
          {[
            { icon: Sprout, title: 'For Farmers', desc: 'Free access to all guides. Optional account for reporting and tracking crop problems.' },
            { icon: Target, title: 'Our Mission', desc: 'Make reliable agricultural guidance accessible to every farmer, on any phone.' },
            { icon: HeartHandshake, title: 'With Experts', desc: 'Registered agricultural experts review reports and share official recommendations.' },
          ].map((c) => (
            <div key={c.title} className="card p-6">
              <c.icon className="w-7 h-7 text-primary-700 mb-3" />
              <h3 className="font-semibold text-ink">{c.title}</h3>
              <p className="text-sm text-muted mt-2">{c.desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-10 text-sm text-muted bg-cream rounded-xl p-4">
          This site is an educational demonstration prototype. Crop data, expert profiles and reports are
          sample content for demonstration purposes.
        </p>
      </div>
    </div>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) return;
    setSent(true);
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div>
      <PageHeader translatable title="Contact Us" subtitle="Questions or feedback? We would love to hear from you." />
      <div className="container-page py-12 grid lg:grid-cols-2 gap-10 max-w-5xl">
        <div className="space-y-5">
          {[
            { icon: Mail, label: 'Email', value: 'support@krishimitra.in' },
            { icon: Phone, label: 'Toll-free helpline', value: '1800-123-4567 (9 AM - 6 PM)' },
            { icon: MapPin, label: 'Address', value: 'KrishiMitra Agri Support Centre, Pune, Maharashtra 411001' },
          ].map((c) => (
            <div key={c.label} className="card p-5 flex items-center gap-4">
              <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <c.icon className="w-5 h-5 text-primary-700" />
              </span>
              <div>
                <div className="text-xs text-muted">{c.label}</div>
                <div className="text-sm font-medium text-ink">{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-6">
          <h2 className="font-semibold text-ink mb-4">Send us a message</h2>
          {sent && <div className="mb-4"><SuccessNote message="Thank you! Your message has been received. This demonstration form does not send real email." /></div>}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="cName" className="input-label">Your name</label>
              <input id="cName" className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="cEmail" className="input-label">Email <span className="text-muted font-normal">(optional)</span></label>
              <input id="cEmail" type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label htmlFor="cMsg" className="input-label">Message</label>
              <textarea id="cMsg" rows={4} className="input-field resize-y" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
            </div>
            <button type="submit" className="btn-primary w-full"><Send className="w-4 h-4" /> Send Message</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <div>
      <PageHeader translatable title="Privacy Policy" subtitle="How KrishiMitra handles your information." />
      <div className="container-page py-12 max-w-3xl space-y-6 text-muted leading-relaxed text-sm">
        <div className="card p-6">
          <h3 className="font-semibold text-ink">Information we collect</h3>
          <p className="mt-2">When you register, we store your name, mobile number, email and role. Reports you submit include your problem description, crop details, location and uploaded photos.</p>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-ink">How your data is used</h3>
          <p className="mt-2">Your reports are shared only with approved agricultural experts to provide guidance. Uploaded photos are stored securely and can be viewed only by you and approved experts. We never sell your data.</p>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-ink">Your choices</h3>
          <p className="mt-2">You can browse all farming guides without an account. You may request deletion of your reports at any time by contacting support.</p>
        </div>
        <p className="text-xs">This is a demonstration prototype; this policy is sample content for the college project.</p>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <div>
      <PageHeader translatable title="Terms of Use" subtitle="Simple rules for using KrishiMitra." />
      <div className="container-page py-12 max-w-3xl space-y-6 text-muted leading-relaxed text-sm">
        <div className="card p-6">
          <h3 className="font-semibold text-ink">Guidance is advisory</h3>
          <p className="mt-2">All crop, fertilizer and disease information is general guidance and sample content. Always confirm with your local agriculture officer or Krishi Vigyan Kendra before acting.</p>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-ink">Expert responses</h3>
          <p className="mt-2">Recommendations come from registered experts. KrishiMitra presents them in good faith but is not liable for outcomes. Disease identification from photos is preliminary, not a guaranteed diagnosis.</p>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-ink">Fair use</h3>
          <p className="mt-2">Do not upload content you do not have the right to share, and do not misuse the reporting system. Accounts that abuse the platform may be removed.</p>
        </div>
        <p className="text-xs">This is a demonstration prototype; these terms are sample content for the college project.</p>
      </div>
    </div>
  );
}
