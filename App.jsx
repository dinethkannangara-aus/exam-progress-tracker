import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardPlus,
  GraduationCap,
  Home,
  LineChart,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  UserRound,
} from "lucide-react";

const PROFILE_KEY = "ppt-profile";
const OL_KEY = "ppt-ol-subjects";
const AL_KEY = "ppt-al-data";

const olSubjectNames = [
  "Sinhala",
  "English",
  "Maths",
  "Science",
  "Buddhism",
  "History",
  "Commerce",
  "ICT",
  "Drama",
];

const streamPresets = {
  maths: {
    name: "Maths Stream",
    subjects: [
      { name: "Combined Mathematics", fixed: true },
      { name: "Physics", fixed: true },
      { name: "Chemistry", fixed: false },
    ],
  },
  bio: {
    name: "Bio Stream",
    subjects: [
      { name: "Biology", fixed: true },
      { name: "Physics", fixed: true },
      { name: "Chemistry", fixed: true },
    ],
  },
  commerce: {
    name: "Commerce Stream",
    subjects: [
      { name: "Accounting", fixed: true },
      { name: "Business Studies", fixed: true },
      { name: "Economics", fixed: true },
    ],
  },
  arts: {
    name: "Arts Stream",
    subjects: [],
  },
  technology: {
    name: "Technology Stream",
    subjects: [
      { name: "Science for Technology", fixed: true },
      { name: "Engineering Technology", fixed: true, selectable: "technology-main" },
      { name: "ICT", fixed: false },
    ],
  },
};

const emptyPaper = {
  subjectId: "",
  year: new Date().getFullYear().toString(),
  type: "Past Paper",
  marks: "",
  totalMarks: "100",
  weakLessons: "",
  notes: "",
};

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function makeSubject(name, fixed = false, extra = {}) {
  return {
    id: createId(),
    name,
    fixed,
    papers: [],
    ...extra,
  };
}

function initialOlSubjects() {
  return olSubjectNames.map((name) => makeSubject(name, true));
}

function percentage(paper) {
  const marks = Number(paper.marks);
  const total = Number(paper.totalMarks || 100);
  if (!Number.isFinite(marks) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.round((marks / total) * 1000) / 10;
}

function averageFor(subject) {
  if (!subject.papers.length) return null;
  const total = subject.papers.reduce((sum, paper) => sum + percentage(paper), 0);
  return Math.round((total / subject.papers.length) * 10) / 10;
}

function improvementFor(subject) {
  if (subject.papers.length < 2) return null;
  const sorted = [...subject.papers].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const first = percentage(sorted[0]);
  const latest = percentage(sorted[sorted.length - 1]);
  return { first, latest, change: Math.round((latest - first) * 10) / 10 };
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

export default function App() {
  const [profile, setProfile] = useState(() => readStorage(PROFILE_KEY, null));
  const [view, setView] = useState(profile ? "tracker" : "home");
  const [olSubjects, setOlSubjects] = useState(() => {
    const saved = readStorage(OL_KEY, null);
    return saved?.length ? saved : initialOlSubjects();
  });
  const [alData, setAlData] = useState(() => readStorage(AL_KEY, { stream: "", subjects: [] }));

  useEffect(() => {
    if (profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(OL_KEY, JSON.stringify(olSubjects));
  }, [olSubjects]);

  useEffect(() => {
    localStorage.setItem(AL_KEY, JSON.stringify(alData));
  }, [alData]);

  function saveProfile(nextProfile) {
    setProfile(nextProfile);
    setView("tracker");
  }

  function resetProfile() {
    localStorage.removeItem(PROFILE_KEY);
    setProfile(null);
    setView("home");
  }

  const activeSubjects = profile?.examType === "A/L" ? alData.subjects : olSubjects;

  return (
    <main className="app-shell">
      <TopNav profile={profile} view={view} setView={setView} resetProfile={resetProfile} />

      {(!profile || view === "home") && <WelcomePage profile={profile} onSave={saveProfile} />}

      {profile?.examType === "O/L" && view === "tracker" && (
        <OlTracker subjects={olSubjects} setSubjects={setOlSubjects} profile={profile} />
      )}

      {profile?.examType === "A/L" && view === "tracker" && (
        <AlTracker data={alData} setData={setAlData} profile={profile} />
      )}

      {profile && view === "progress" && (
        <ProgressPage
          examType={profile.examType}
          stream={alData.stream ? streamPresets[alData.stream]?.name : ""}
          subjects={activeSubjects}
        />
      )}
    </main>
  );
}

function TopNav({ profile, view, setView, resetProfile }) {
  return (
    <header className="top-nav">
      <button className="brand" type="button" onClick={() => setView("home")}>
        <GraduationCap size={22} aria-hidden="true" />
        <span>Past Paper Tracker</span>
      </button>
      <nav aria-label="Main navigation">
        <button className={view === "home" ? "active" : ""} type="button" onClick={() => setView("home")}>
          <Home size={17} aria-hidden="true" />
          Home
        </button>
        <button
          className={view === "tracker" ? "active" : ""}
          type="button"
          onClick={() => profile && setView("tracker")}
          disabled={!profile}
        >
          <ClipboardPlus size={17} aria-hidden="true" />
          Tracker
        </button>
        <button
          className={view === "progress" ? "active" : ""}
          type="button"
          onClick={() => profile && setView("progress")}
          disabled={!profile}
        >
          <LineChart size={17} aria-hidden="true" />
          Progress
        </button>
      </nav>
      {profile && (
        <button className="reset-button" type="button" onClick={resetProfile}>
          <RefreshCw size={16} aria-hidden="true" />
          Reset profile
        </button>
      )}
    </header>
  );
}

function WelcomePage({ profile, onSave }) {
  const [name, setName] = useState(profile?.name || "");
  const [examType, setExamType] = useState(profile?.examType || "O/L");

  function submit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onSave({ name: trimmedName, examType });
  }

  return (
    <section className="welcome-page">
      <div className="hero-copy">
        <p className="eyebrow">
          <Sparkles size={16} aria-hidden="true" />
          Personal study dashboard
        </p>
        <h1>Track past papers with a clear plan for your next attempt.</h1>
        <p>
          Save marks, weak lessons, and mistake notes in one calm workspace built for Sri Lankan
          O/L and A/L students.
        </p>
      </div>

      <form className="setup-card" onSubmit={submit}>
        <div className="form-title">
          <UserRound aria-hidden="true" />
          <div>
            <h2>Student setup</h2>
            <p>Your profile stays on this device.</p>
          </div>
        </div>

        <label>
          Student name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your name"
            required
          />
        </label>

        <fieldset>
          <legend>Exam type</legend>
          <div className="segmented">
            {["O/L", "A/L"].map((type) => (
              <button
                className={examType === type ? "selected" : ""}
                key={type}
                type="button"
                onClick={() => setExamType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </fieldset>

        <button className="primary-action" type="submit">
          Continue
        </button>
      </form>
    </section>
  );
}

function OlTracker({ subjects, setSubjects, profile }) {
  const [paperForm, setPaperForm] = useState(() => ({ ...emptyPaper, subjectId: subjects[0]?.id || "" }));

  useEffect(() => {
    if (!paperForm.subjectId && subjects[0]) {
      setPaperForm((form) => ({ ...form, subjectId: subjects[0].id }));
    }
  }, [paperForm.subjectId, subjects]);

  function addPaper(event) {
    event.preventDefault();
    savePaper(setSubjects, paperForm, true);
    setPaperForm((form) => ({ ...emptyPaper, subjectId: form.subjectId, totalMarks: "100" }));
  }

  return (
    <TrackerLayout
      title="O/L Past Paper Tracker"
      subtitle={`${profile.name}, enter marks out of 100 and keep each subject's progress separate.`}
      subjects={subjects}
      setSubjects={setSubjects}
      paperForm={paperForm}
      setPaperForm={setPaperForm}
      addPaper={addPaper}
      lockTotal
      allowSubjectEditing={false}
    />
  );
}

function AlTracker({ data, setData, profile }) {
  const [newSubject, setNewSubject] = useState("");
  const [paperForm, setPaperForm] = useState(() => ({
    ...emptyPaper,
    subjectId: data.subjects[0]?.id || "",
  }));

  useEffect(() => {
    if (!paperForm.subjectId && data.subjects[0]) {
      setPaperForm((form) => ({ ...form, subjectId: data.subjects[0].id }));
    }
  }, [data.subjects, paperForm.subjectId]);

  function selectStream(stream) {
    const preset = streamPresets[stream];
    setData({
      stream,
      subjects: preset.subjects.map((subject) => makeSubject(subject.name, subject.fixed, subject)),
    });
    setPaperForm((form) => ({ ...form, subjectId: "" }));
  }

  function addSubject(event) {
    event.preventDefault();
    const name = newSubject.trim();
    if (!name) return;
    setData((current) => ({
      ...current,
      subjects: [...current.subjects, makeSubject(name, false)],
    }));
    setNewSubject("");
  }

  function updateSubjectName(subjectId, name) {
    setData((current) => ({
      ...current,
      subjects: current.subjects.map((subject) =>
        subject.id === subjectId ? { ...subject, name } : subject,
      ),
    }));
  }

  function updateTechnologySubject(subjectId, name) {
    updateSubjectName(subjectId, name);
  }

  function removeSubject(subjectId) {
    setData((current) => ({
      ...current,
      subjects: current.subjects.filter((subject) => subject.id !== subjectId || subject.fixed),
    }));
    setPaperForm((form) => ({ ...form, subjectId: form.subjectId === subjectId ? "" : form.subjectId }));
  }

  function addPaper(event) {
    event.preventDefault();
    savePaper((updater) => setData((current) => ({ ...current, subjects: updater(current.subjects) })), paperForm);
    setPaperForm((form) => ({ ...emptyPaper, subjectId: form.subjectId, totalMarks: "100" }));
  }

  return (
    <section className="tracker-page">
      <PageHeader
        title="A/L Past Paper Tracker"
        subtitle={`${profile.name}, choose your stream and track averages by subject.`}
      />

      <div className="stream-grid">
        {Object.entries(streamPresets).map(([key, stream]) => (
          <button
            className={data.stream === key ? "stream-card selected" : "stream-card"}
            key={key}
            type="button"
            onClick={() => selectStream(key)}
          >
            <BookOpen aria-hidden="true" />
            <span>{stream.name}</span>
          </button>
        ))}
      </div>

      {data.stream && (
        <>
          <section className="panel subject-manager">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Stream subjects</p>
                <h2>{streamPresets[data.stream].name}</h2>
              </div>
              <CheckCircle2 aria-hidden="true" />
            </div>

            <div className="editable-subjects">
              {data.subjects.map((subject) => (
                <div className="editable-subject" key={subject.id}>
                  {subject.selectable === "technology-main" ? (
                    <select
                      value={subject.name}
                      onChange={(event) => updateTechnologySubject(subject.id, event.target.value)}
                    >
                      <option>Engineering Technology</option>
                      <option>Bio Systems Technology</option>
                    </select>
                  ) : subject.fixed ? (
                    <strong>{subject.name}</strong>
                  ) : (
                    <input
                      value={subject.name}
                      onChange={(event) => updateSubjectName(subject.id, event.target.value)}
                    />
                  )}
                  <span>{subject.fixed ? "Fixed" : "Editable"}</span>
                  {!subject.fixed && (
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => removeSubject(subject.id)}
                      aria-label={`Remove ${subject.name}`}
                      title={`Remove ${subject.name}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form className="subject-form" onSubmit={addSubject}>
              <label>
                Add subject
                <input
                  value={newSubject}
                  onChange={(event) => setNewSubject(event.target.value)}
                  placeholder={data.stream === "arts" ? "e.g. Political Science" : "Optional subject"}
                />
              </label>
              <button type="submit">
                <Plus size={18} aria-hidden="true" />
                Add
              </button>
            </form>
          </section>

          <TrackerLayout
            title=""
            subtitle=""
            subjects={data.subjects}
            setSubjects={(updater) => setData((current) => ({ ...current, subjects: updater(current.subjects) }))}
            paperForm={paperForm}
            setPaperForm={setPaperForm}
            addPaper={addPaper}
          />
        </>
      )}
    </section>
  );
}

function TrackerLayout({
  title,
  subtitle,
  subjects,
  setSubjects,
  paperForm,
  setPaperForm,
  addPaper,
  lockTotal = false,
  allowSubjectEditing = true,
}) {
  const stats = useSubjectStats(subjects);
  const recentPapers = useMemo(
    () =>
      subjects
        .flatMap((subject) =>
          subject.papers.map((paper) => ({ ...paper, subjectName: subject.name, subjectId: subject.id })),
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5),
    [subjects],
  );

  function deletePaper(subjectId, paperId) {
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === subjectId
          ? { ...subject, papers: subject.papers.filter((paper) => paper.id !== paperId) }
          : subject,
      ),
    );
  }

  return (
    <>
      {title && <PageHeader title={title} subtitle={subtitle} />}

      <section className="workspace-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Add paper</p>
              <h2>Marks and notes</h2>
            </div>
            <ClipboardPlus aria-hidden="true" />
          </div>

          <form className="paper-form" onSubmit={addPaper}>
            <label>
              Subject
              <select
                value={paperForm.subjectId}
                onChange={(event) =>
                  setPaperForm((form) => ({ ...form, subjectId: event.target.value }))
                }
              >
                {subjects.length ? (
                  subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))
                ) : (
                  <option value="">Add a subject first</option>
                )}
              </select>
            </label>

            <div className="form-row">
              <label>
                Year
                <input
                  value={paperForm.year}
                  onChange={(event) => setPaperForm((form) => ({ ...form, year: event.target.value }))}
                  inputMode="numeric"
                />
              </label>
              <label>
                Paper type
                <input
                  value={paperForm.type}
                  onChange={(event) => setPaperForm((form) => ({ ...form, type: event.target.value }))}
                  placeholder="Past / Model / Term"
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Marks
                <input
                  value={paperForm.marks}
                  onChange={(event) => setPaperForm((form) => ({ ...form, marks: event.target.value }))}
                  max={Number(paperForm.totalMarks || 100)}
                  min="0"
                  type="number"
                  required
                />
              </label>
              {!lockTotal && (
                <label>
                  Total marks
                  <input
                    value={paperForm.totalMarks}
                    onChange={(event) =>
                      setPaperForm((form) => ({ ...form, totalMarks: event.target.value }))
                    }
                    min="1"
                    type="number"
                    required
                  />
                </label>
              )}
            </div>

            <label>
              Weak lessons
              <textarea
                value={paperForm.weakLessons}
                onChange={(event) =>
                  setPaperForm((form) => ({ ...form, weakLessons: event.target.value }))
                }
                placeholder="Lessons, units, or question types to revise"
              />
            </label>

            <label>
              Mistake notes
              <textarea
                value={paperForm.notes}
                onChange={(event) => setPaperForm((form) => ({ ...form, notes: event.target.value }))}
                placeholder="What caused lost marks? What will you change next time?"
              />
            </label>

            <button className="primary-action" type="submit" disabled={!subjects.length}>
              <Plus size={18} aria-hidden="true" />
              Save paper
            </button>
          </form>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Recent work</p>
              <h2>Latest papers</h2>
            </div>
            <BarChart3 aria-hidden="true" />
          </div>
          <div className="recent-list">
            {recentPapers.length ? (
              recentPapers.map((paper) => (
                <article className="paper-row" key={paper.id}>
                  <div>
                    <strong>{paper.subjectName}</strong>
                    <span>
                      {paper.year} {paper.type} - {formatDate(paper.createdAt)}
                    </span>
                  </div>
                  <b>{percentage(paper)}%</b>
                </article>
              ))
            ) : (
              <p className="empty-state">No papers saved yet.</p>
            )}
          </div>
        </div>
      </section>

      <SubjectOverview
        allowSubjectEditing={allowSubjectEditing}
        deletePaper={deletePaper}
        setSubjects={setSubjects}
        subjects={stats}
      />
    </>
  );
}

function ProgressPage({ examType, stream, subjects }) {
  const stats = useSubjectStats(subjects);
  const strongest = stats.filter((subject) => subject.average !== null).sort((a, b) => b.average - a.average)[0];
  const weakest = stats.filter((subject) => subject.average !== null).sort((a, b) => a.average - b.average)[0];

  return (
    <section className="progress-page">
      <PageHeader
        title="Progress"
        subtitle={
          examType === "A/L"
            ? `${stream || "A/L"} averages, strongest subject, weakest subject, and subject-wise improvement.`
            : "O/L subject-wise improvement only, without comparing different subjects together."
        }
      />

      {examType === "A/L" && (
        <section className="insight-grid">
          <InsightCard title="Strongest subject" value={strongest?.name || "Add papers"} detail={strongest ? `${strongest.average}% average` : "No averages yet."} icon={<Target />} />
          <InsightCard title="Weakest subject" value={weakest?.name || "Add papers"} detail={weakest ? `${weakest.average}% average` : "No averages yet."} icon={<BookOpen />} />
          <InsightCard title="Tracked papers" value={stats.reduce((sum, subject) => sum + subject.papers.length, 0)} detail="Saved across your A/L subjects" icon={<BarChart3 />} />
        </section>
      )}

      <SubjectOverview allowSubjectEditing={false} subjects={stats} progressOnly />
    </section>
  );
}

function SubjectOverview({ subjects, setSubjects, deletePaper, allowSubjectEditing, progressOnly = false }) {
  function deleteSubject(subjectId) {
    if (!setSubjects) return;
    setSubjects((current) => current.filter((subject) => subject.id !== subjectId || subject.fixed));
  }

  return (
    <section className="subjects-section">
      <div className="section-title">
        <p className="eyebrow">Subject overview</p>
        <h2>{progressOnly ? "Subject-wise improvement" : "Papers by subject"}</h2>
      </div>

      <div className="subject-grid">
        {subjects.length ? (
          subjects.map((subject) => (
            <article className="subject-card" key={subject.id}>
              <div className="subject-card-head">
                <div>
                  <h3>{subject.name}</h3>
                  <p>{subject.papers.length} saved paper{subject.papers.length === 1 ? "" : "s"}</p>
                </div>
                {allowSubjectEditing && !subject.fixed && (
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => deleteSubject(subject.id)}
                    aria-label={`Delete ${subject.name}`}
                    title={`Delete ${subject.name}`}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="average-meter">
                <div>
                  <span style={{ width: `${subject.average ?? 0}%` }} />
                </div>
                <strong>{subject.average ?? "--"}%</strong>
              </div>

              <ImprovementLine subject={subject} />

              {!progressOnly && (
                <div className="paper-stack">
                  {subject.papers.length ? (
                    [...subject.papers].reverse().map((paper) => (
                      <article className="paper-card" key={paper.id}>
                        <div className="paper-card-top">
                          <div>
                            <strong>
                              {paper.year} {paper.type}
                            </strong>
                            <span>
                              {paper.marks}/{paper.totalMarks} - {percentage(paper)}%
                            </span>
                          </div>
                          {deletePaper && (
                            <button
                              className="icon-button"
                              type="button"
                              onClick={() => deletePaper(subject.id, paper.id)}
                              aria-label={`Delete ${paper.year} ${paper.type}`}
                              title="Delete paper"
                            >
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        {paper.weakLessons && (
                          <p>
                            <b>Weak lessons:</b> {paper.weakLessons}
                          </p>
                        )}
                        {paper.notes && (
                          <p>
                            <b>Mistakes:</b> {paper.notes}
                          </p>
                        )}
                      </article>
                    ))
                  ) : (
                    <p className="empty-state">No papers for this subject yet.</p>
                  )}
                </div>
              )}
            </article>
          ))
        ) : (
          <p className="empty-state wide-empty">Choose a stream or add subjects to begin tracking papers.</p>
        )}
      </div>
    </section>
  );
}

function ImprovementLine({ subject }) {
  const improvement = improvementFor(subject);
  if (!improvement) return <p className="improvement-line">Add at least two papers to see improvement.</p>;
  const positive = improvement.change >= 0;
  return (
    <p className={positive ? "improvement-line positive" : "improvement-line negative"}>
      {subject.name} {improvement.first}% -> {improvement.latest}% = {positive ? "+" : ""}
      {improvement.change}%
    </p>
  );
}

function PageHeader({ title, subtitle }) {
  return (
    <section className="page-header">
      <p className="eyebrow">
        <GraduationCap size={16} aria-hidden="true" />
        Study workspace
      </p>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </section>
  );
}

function InsightCard({ title, value, detail, icon }) {
  return (
    <article className="insight-card">
      <div className="insight-icon">{icon}</div>
      <span>{title}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function useSubjectStats(subjects) {
  return useMemo(
    () =>
      subjects.map((subject) => ({
        ...subject,
        average: averageFor(subject),
      })),
    [subjects],
  );
}

function savePaper(setSubjects, paperForm, forceHundred = false) {
  const marks = Number(paperForm.marks);
  const totalMarks = forceHundred ? 100 : Number(paperForm.totalMarks || 100);
  if (!paperForm.subjectId || Number.isNaN(marks) || Number.isNaN(totalMarks) || totalMarks <= 0) {
    return;
  }

  const paper = {
    id: createId(),
    year: paperForm.year.trim(),
    type: paperForm.type.trim() || "Past Paper",
    marks,
    totalMarks,
    weakLessons: paperForm.weakLessons.trim(),
    notes: paperForm.notes.trim(),
    createdAt: new Date().toISOString(),
  };

  setSubjects((current) =>
    current.map((subject) =>
      subject.id === paperForm.subjectId ? { ...subject, papers: [...subject.papers, paper] } : subject,
    ),
  );
}
