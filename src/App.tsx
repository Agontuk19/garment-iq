import { useEffect } from 'react';
import { Catalogue } from './academy/Catalogue';
import { CoursePlayer } from './academy/CoursePlayer';
import { MyLearning } from './academy/MyLearning';
import { TrainingHub } from './academy/TrainingHub';
import { Shell } from './app/Shell';
import { AppProvider, canAccess, landingFor, useApp } from './app/state';
import { Landing } from './landing/Landing';
import { Investigation } from './quality/Investigation';
import { QualityOverview } from './quality/QualityOverview';
import { Inspections } from './screens/Inspections';
import { Record } from './screens/Record';
import { Workspace } from './screens/Workspace';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles.css';

function Redirect() {
  const { ds, persona, navigate } = useApp();
  useEffect(() => { navigate(landingFor(ds, persona)); }, [ds, persona, navigate]);
  return null;
}

function Router() {
  const { route, persona } = useApp();
  if (route.screen === 'LANDING') return <Landing />;
  if (!canAccess(persona, route.screen)) return <Redirect />;
  switch (route.screen) {
    case 'INS-01': return <Shell title="Inspections" subtitle="AI-assisted inspection · Line 3"><Inspections /></Shell>;
    case 'INS-02': return <Shell title="Inspection workspace" subtitle="AI detects · you verify"><Workspace /></Shell>;
    case 'INS-03': return <Shell title="Inspection record" subtitle="AI suggestion vs verified result"><Record key={route.params?.id} /></Shell>;
    case 'QI-01': return <Shell title={persona === 'admin' ? 'Factory overview' : 'Quality overview'}><QualityOverview /></Shell>;
    case 'QI-02': return <Shell title="Defect investigation"><Investigation /></Shell>;
    case 'ACA-01': return <Shell title="My learning"><MyLearning /></Shell>;
    case 'ACA-02': return <Shell title="Course"><CoursePlayer key={`${route.params?.id}-${route.params?.enrolment ?? ''}`} /></Shell>;
    case 'ACA-03': return <Shell title="Course catalogue"><Catalogue /></Shell>;
    case 'TRN-01': return <Shell title="Training hub"><TrainingHub /></Shell>;
    default: return <Redirect />;
  }
}

export function App() {
  return <AppProvider><Router /></AppProvider>;
}
