import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Btn, Screen, Toast } from './components'
import { I18nProvider, useI18n } from './i18n'
import { StoreProvider, useStore } from './store'
import { AIResult, AIUnsure, Home, NotForPickup, Onboarding, Snap, WritePost } from './screens/Entry'
import { CollectorPickups, CompletePickup, DropOff, MapScreen, PostDetail, Reserve, RouteScreen } from './screens/Collector'
import { Admin, Guide, Impact, MyShares, Notifications, PickedUp } from './screens/Resident'

function Pickups() {
  const { role } = useStore()
  return role === 'collector' ? <CollectorPickups /> : <MyShares />
}

/** Shows loading or a retry button until the first load is done. */
function NeedsData() {
  const { data, loadError, waking, reload } = useStore()
  const { t } = useI18n()
  if (data) return <Outlet />
  return (
    <Screen title="">
      <p className="muted center pad" role="status">{t(loadError ? 'error.load' : waking ? 'common.waking' : 'common.loading')}</p>
      {loadError && <Btn onClick={reload}>{t('error.retry')}</Btn>}
    </Screen>
  )
}

function ErrorToast() {
  const { error } = useStore()
  const { t } = useI18n()
  return <Toast text={error && t(error)} />
}

export default function App() {
  return (
    <I18nProvider>
      <StoreProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Onboarding />} />
            <Route path="/snap" element={<Snap />} />
            <Route path="/result" element={<AIResult />} />
            <Route path="/unsure" element={<AIUnsure />} />
            <Route path="/not-for-pickup" element={<NotForPickup />} />
            <Route path="/post/new" element={<WritePost />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/guide" element={<Guide />} />
            <Route element={<NeedsData />}>
              <Route path="/home" element={<Home />} />
              <Route path="/map" element={<MapScreen />} />
              <Route path="/post/:id" element={<PostDetail />} />
              <Route path="/reserve/:id" element={<Reserve />} />
              <Route path="/route" element={<RouteScreen />} />
              <Route path="/pickups" element={<Pickups />} />
              <Route path="/pickup/:id/complete" element={<CompletePickup />} />
              <Route path="/picked-up/:id" element={<PickedUp />} />
              <Route path="/dropoff" element={<DropOff />} />
              <Route path="/impact" element={<Impact />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ErrorToast />
        </HashRouter>
      </StoreProvider>
    </I18nProvider>
  )
}
