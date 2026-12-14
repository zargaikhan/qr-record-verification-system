import { FormEvent, useEffect, useState } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import {
  BadgeCheck, FilePlus2, LogIn, LogOut, QrCode,
  ShieldCheck, Search, RefreshCw, Download, Trash2,
  Camera, ImagePlus
} from 'lucide-react';

const API_BASE = 'https://qr-record-verification-system.onrender.com';
const photoSrc = (url: string | null) => url ? API_BASE + new URL(url).pathname : '';

type RecordItem = {
  id: number;
  name: string;
  surname: string;
  dateOfIssue: string;
  documentNumber: string;
  passportCountry: string;
  visaCategory: string;
  visaSubCategory: string;
  applicationType: string;
  stayingFacility: string;
  visaStartDate: string;
  visaEndDate: string;
  visaDuration: number;
  verificationUrl: string;
  photoUrl: string | null;
  status: 'VALID' | 'REVOKED';
  createdAt: string;
};

type PublicRecord = Omit<
  RecordItem,
  'id' | 'verificationUrl' | 'createdAt'
>;

const emptyForm = {
  name: '',
  surname: '',
  dateOfIssue: '',
  documentNumber: '',
  passportCountry: '',
  visaCategory: '',
  visaSubCategory: '',
  applicationType: '',
  stayingFacility: '',
  visaStartDate: '',
  visaEndDate: '',
  visaDuration: ''
};

function authHeader(username: string, password: string) {
  return 'Basic ' + btoa(`${username}:${password}`);
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top">
        <div className="brand">
          <ShieldCheck size={25} />
          <div>
            <b>Record Verification Portal</b>
            <small>QR-based record validation</small>
          </div>
        </div>
        <nav>
          <Link to="/">Verify</Link>
          <Link to="/admin">Administration</Link>
        </nav>
      </header>
      {children}
      <footer>
        Demonstration software · Use approved data and security controls before production deployment
      </footer>
    </>
  );
}

function VerifyPage() {
  const { token } = useParams();
  const [record, setRecord] = useState<PublicRecord | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let activeController: AbortController | null = null;

    setLoading(true);
    setError('');
    setRecord(null);

    async function checkRecord() {
      let lastError = 'Unable to connect to the server.';

      try {
        for (let attempt = 1; attempt <= 3; attempt++) {
          if (cancelled) return;

          const controller = new AbortController();
          activeController = controller;

          const timeoutId = window.setTimeout(
            () => controller.abort(),
            90000
          );

          try {
            const response = await fetch(
             API_BASE + `/api/public/verify/${encodeURIComponent(token ?? '')}`,
              {
                signal: controller.signal,
                cache: 'no-store'
              }
            );

            const data = await response.json().catch(() => null);

            if (!response.ok) {
              const message =
                data?.error || data?.message || 'Record not found';

              if (response.status < 500) {
                if (!cancelled) setError(message);
                return;
              }

              throw new Error(message);
            }

            if (!cancelled) setRecord(data);
            return;

          } catch (e) {
            if (cancelled) return;

            lastError =
              e instanceof Error && e.name === 'AbortError'
                ? 'Server response timed out.'
                : e instanceof Error
                  ? e.message
                  : 'Unable to connect to the server.';

          } finally {
            window.clearTimeout(timeoutId);
          }

          if (attempt < 3 && !cancelled) {
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        }

        if (!cancelled) {
          setError(lastError);
        }

      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    checkRecord();

    return () => {
      cancelled = true;
      activeController?.abort();
    };
  }, [token]);

  const fields = record ? [
    ['Name', `${record.name} ${record.surname}`],
    ['Passport No', record.documentNumber],
    ['Passport Country', record.passportCountry],
    ['Visa Category', record.visaCategory],
    ['Visa Sub Category', record.visaSubCategory],
    ['Application Type', record.applicationType],
    ['Staying Facility', record.stayingFacility],
    ['Visa Start Date', record.visaStartDate],
    ['Visa End Date', record.visaEndDate],
    ['Visa Duration', `${record.visaDuration ?? '—'} day(s)`]
  ] : [];

  return (
    <main className="verify-page">
      <section className="verify-card">
        <div className="verify-accent"></div>

        {loading ? (
          <p className="verify-message">Checking record...</p>
        ) : error ? (
          <div className="error">
            <b>Record not found</b>
            <p>{error}</p>
          </div>
        ) : record && (
          <>
            <div className="verify-logo">
              <img src="/website-logo.png" alt="Demo website logo" />
            </div>

            <div className="verify-reference">
              <span>Visa Reference Number -</span>
              <strong>88006585639</strong>
            </div>

            {record.photoUrl && (
              <div className="verification-photo">
                <img
                  src={photoSrc(record.photoUrl)}
                  alt={`${record.name} ${record.surname}`}
                />
              </div>
            )}

            <div className="verify-details">
              {fields.map(([label, value]) => (
                <div className="verify-field" key={label}>
                  <span>{label}</span>
                  <strong>{value || '—'}</strong>
                </div>
              ))}
            </div>

            <div className="verify-actions">
              <a
                href="https://visa.nadra.gov.pk/e-visa/"
                className="verify-back-button"
              >
                Back to Login
              </a>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function AdminPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [logged, setLogged] = useState(false);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [qr, setQr] = useState<{ id: number; url: string } | null>(null);

  const headers = () => ({
    Authorization: authHeader(username, password),
    'Content-Type': 'application/json'
  });

  async function load() {
    setBusy(true);
    setError('');

    try {
      const r = await fetch(API_BASE + '/api/admin/records', {
        headers: headers()
      });

      if (!r.ok) {
        throw new Error(
          r.status === 401
            ? 'Incorrect username or password'
            : 'Could not load records'
        );
      }

      setRecords(await r.json());
      setLogged(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
      setLogged(false);
    } finally {
      setBusy(false);
    }
  }

  async function login(e: FormEvent) {
    e.preventDefault();
    await load();
  }

  function selectPhoto(file: File | undefined) {
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Photo must not exceed 5 MB.');
      return;
    }

    setError('');
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      const payload = {
        ...form,
        visaDuration: Number(form.visaDuration)
      };

      const r = await fetch(API_BASE + '/api/admin/records', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(payload)
      });

      const data = await r.json();

      if (!r.ok) {
        throw new Error(data.message || data.error || 'Could not create record');
      }

      let photoError = '';

      if (photo) {
        const photoData = new FormData();
        photoData.append('photo', photo);

        try {
          const photoResponse = await fetch(
            API_BASE + `/api/admin/records/${data.id}/photo`,
            {
              method: 'POST',
              headers: {
                Authorization: authHeader(username, password)
              },
              body: photoData
            }
          );

          if (!photoResponse.ok) {
            const photoResult = await photoResponse.json().catch(() => ({}));
            throw new Error(
              photoResult.message || photoResult.error || 'Photo upload failed'
            );
          }
        } catch (e) {
          photoError = e instanceof Error ? e.message : 'Photo upload failed';
        }
      }

      setForm({ ...emptyForm });
      setPhoto(null);
      setPhotoPreview('');

      await load();

      if (photoError) {
        setError(`Record created, but photo upload failed: ${photoError}`);
      }

      const qrResponse = await fetch(
        API_BASE + `/api/admin/records/${data.id}/qr`,
        { headers: headers() }
      );

      if (qrResponse.ok) {
        const qrBlob = await qrResponse.blob();
        setQr({
          id: data.id,
          url: URL.createObjectURL(qrBlob)
        });
      } else {
        setQr({ id: data.id, url: data.verificationUrl });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  async function showQr(rec: RecordItem) {
    try {
      const r = await fetch(API_BASE + `/api/admin/records/${rec.id}/qr`, {
        headers: headers()
      });

      if (!r.ok) throw new Error('Could not load QR code');

      const blob = await r.blob();
      setQr({
        id: rec.id,
        url: URL.createObjectURL(blob)
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    }
  }

  async function setStatus(
    rec: RecordItem,
    status: 'VALID' | 'REVOKED'
  ) {
    const r = await fetch(
      API_BASE + `/api/admin/records/${rec.id}/status?status=${status}`,
      {
        method: 'PATCH',
        headers: headers()
      }
    );

    if (!r.ok) {
      setError('Could not update status');
      return;
    }

    await load();
  }

  async function deleteRecord(rec: RecordItem) {
    const confirmed = window.confirm(
      `Permanently delete the record for ${rec.name} ${rec.surname} (Passport: ${rec.documentNumber})?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(rec.id);
    setError('');

    try {
      const r = await fetch(API_BASE + `/api/admin/records/${rec.id}`, {
        method: 'DELETE',
        headers: headers()
      });

      if (!r.ok) {
        throw new Error(
          r.status === 404
            ? 'Record was not found'
            : 'Could not delete record'
        );
      }

      setRecords(previous => previous.filter(item => item.id !== rec.id));

      if (qr?.id === rec.id) {
        if (qr.url.startsWith('blob:')) URL.revokeObjectURL(qr.url);
        setQr(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  }

  function logout() {
    setLogged(false);
    setPassword('');
    setRecords([]);
    setQr(null);
    setPhoto(null);
    setPhotoPreview('');
  }

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  return (
    <Layout>
      <main className="wide">
        <div className="page-title">
          <div>
            <h1>Administration</h1>
            <p className="muted">Register and manage visa records.</p>
          </div>

          {logged && (
            <button className="outline" onClick={logout}>
              <LogOut size={16} /> Sign out
            </button>
          )}
        </div>

        {!logged ? (
          <section className="panel login">
            <div className="icon-circle"><LogIn /></div>
            <h2>Administrator sign in</h2>
            <p className="muted tiny">
              Use the administrator credentials configured in your environment file.
            </p>

            <form onSubmit={login} className="form">
              <label>
                Username
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </label>

              <button disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            {error && <p className="error-text">{error}</p>}
          </section>
        ) : (
          <>
            <div className="admin-grid">
              <section className="panel">
                <h2><FilePlus2 size={19} /> Register new record</h2>

                <form className="form" onSubmit={create}>
                  <label>Name
                    <input
                      value={form.name}
                      onChange={e => updateField('name', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Surname
                    <input
                      value={form.surname}
                      onChange={e => updateField('surname', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Date of Issue
                    <input
                      type="date"
                      value={form.dateOfIssue}
                      onChange={e => updateField('dateOfIssue', e.target.value)}
                      required
                    />
                  </label>

                  <label>Passport No
                    <input
                      value={form.documentNumber}
                      onChange={e => updateField('documentNumber', e.target.value)}
                      maxLength={80}
                      required
                    />
                  </label>

                  <label>Passport Country
                    <input
                      value={form.passportCountry}
                      onChange={e => updateField('passportCountry', e.target.value)}
                      maxLength={80}
                      required
                    />
                  </label>

                  <label>Visa Category
                    <input
                      value={form.visaCategory}
                      onChange={e => updateField('visaCategory', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Visa Sub Category
                    <input
                      value={form.visaSubCategory}
                      onChange={e => updateField('visaSubCategory', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Application Type
                    <input
                      value={form.applicationType}
                      onChange={e => updateField('applicationType', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Staying Facility
                    <input
                      value={form.stayingFacility}
                      onChange={e => updateField('stayingFacility', e.target.value)}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>Visa Start Date
                    <input
                      type="date"
                      value={form.visaStartDate}
                      onChange={e => updateField('visaStartDate', e.target.value)}
                      required
                    />
                  </label>

                  <label>Visa End Date
                    <input
                      type="date"
                      value={form.visaEndDate}
                      onChange={e => updateField('visaEndDate', e.target.value)}
                      required
                    />
                  </label>

                  <label>Visa Duration (days)
                    <input
                      type="number"
                      min="1"
                      value={form.visaDuration}
                      onChange={e => updateField('visaDuration', e.target.value)}
                      required
                    />
                  </label>

                  <div className="photo-upload">
                    <label htmlFor="applicant-photo"></label>

                    <input
                      id="applicant-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={e => selectPhoto(e.target.files?.[0])}
                    />

                    <p className="muted tiny">
                      JPEG, PNG or WebP · Maximum 5 MB
                    </p>

                    {photoPreview && (
                      <div className="photo-preview">
                        <img src={photoPreview} alt="Selected applicant preview" />
                        <button
                          type="button"
                          className="outline small-btn"
                          onClick={() => {
                            setPhoto(null);
                            setPhotoPreview('');
                            const input = document.getElementById('applicant-photo') as HTMLInputElement | null;
                            if (input) input.value = '';
                          }}
                        >
                          Remove photo
                        </button>
                      </div>
                    )}
                  </div>

                  <button disabled={busy}>
                    <FilePlus2 size={16} />
                    {busy ? 'Saving record…' : 'Create record & generate QR'}
                  </button>
                </form>

                {error && <p className="error-text">{error}</p>}
              </section>

              <section className="panel">
                <div className="section-head">
                  <h2>Registered records</h2>
                  <button
                    className="outline small-btn"
                    onClick={load}
                    disabled={busy}
                  >
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                {records.length === 0 ? (
                  <p className="muted">No records registered yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Passport No.</th>
                          <th>Status</th>
                          <th>Photo</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map(r => (
                          <tr key={r.id}>
                            <td>
                              {r.name} {r.surname}
                              <small>{r.dateOfIssue}</small>
                            </td>
                            <td>{r.documentNumber}</td>
                            <td>
                              <span className={r.status === 'VALID' ? 'pill good' : 'pill bad'}>
                                {r.status}
                              </span>
                            </td>
                            <td>
                              {r.photoUrl ? (
                                <img
                                  className="admin-photo-thumb"
                                  src={photoSrc(r.photoUrl)}
                                  alt="Applicant"
                                />
                              ) : (
                                <span className="muted tiny">No photo</span>
                              )}
                            </td>
                            <td className="actions">
                              <button className="mini" onClick={() => showQr(r)}>
                                <QrCode size={14} /> QR
                              </button>

                              <button
                                className="mini neutral"
                                onClick={() => setStatus(
                                  r,
                                  r.status === 'VALID' ? 'REVOKED' : 'VALID'
                                )}
                              >
                                {r.status === 'VALID' ? 'Revoke' : 'Restore'}
                              </button>

                              <button
                                className="mini delete-btn"
                                onClick={() => deleteRecord(r)}
                                disabled={deletingId === r.id}
                                title="Permanently delete this record"
                              >
                                <Trash2 size={14} />
                                {deletingId === r.id ? 'Deleting…' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {error && <p className="error-text">{error}</p>}
              </section>
            </div>

            {qr && (
              <section className="panel qr-panel">
                <div>
                  <h2>QR code for record #{qr.id}</h2>
                  <p className="muted tiny">
                    This QR opens the public verification page for this record.
                  </p>
                  <a href={qr.url} target="_blank" rel="noreferrer">
                    Open verification page / QR image
                  </a>
                </div>

                {qr.url.startsWith('blob:') ? (
                  <img src={qr.url} alt="Record QR code" />
                ) : (
                  <p className="muted">QR code is loading…</p>
                )}

                {qr.url.startsWith('blob:') && (
                  <a
                    className="button-link"
                    href={qr.url}
                    download={`record-${qr.id}-qr.png`}
                  >
                    <Download size={16} /> Download QR PNG
                  </a>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </Layout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Layout>
            <main className="narrow">
              <div className="hero">
                <div className="icon-circle"><Search size={28} /></div>
                <h1>Verify a record</h1>
                <p>
                  Use the QR code printed on the record to open its verification page.
                </p>
                <Link className="button-link" to="/admin">
                  Go to administration
                </Link>
              </div>
            </main>
          </Layout>
        }
      />

      <Route path="/verify/:token" element={<VerifyPage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}

