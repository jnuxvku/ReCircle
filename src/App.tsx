import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './i18n'
import { StoreProvider, useStore } from './store'
import { AIResult, AIUnsure, Home, Login, NotForPickup, Onboarding, Snap, Verify, WritePost } from './screens/Entry'
import { CollectorPickups, CompletePickup, DropOff, MapScreen, PostDetail, Reserve, RouteScreen } from './screens/Collector'
import { Admin, Guide, Impact, MyShares, Notifications, PickedUp } from './screens/Resident'

function Pickups() {
  const { role } = useStore()
  return role === 'collector' ? <CollectorPickups /> : <MyShares />
}

export default function App() {
  return (
    <I18nProvider>
      <StoreProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Onboarding />} />
            <Route path="/login" element={<Login />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/home" element={<Home />} />
            <Route path="/snap" element={<Snap />} />
            <Route path="/result" element={<AIResult />} />
            <Route path="/unsure" element={<AIUnsure />} />
            <Route path="/not-for-pickup" element={<NotForPickup />} />
            <Route path="/post/new" element={<WritePost />} />
            <Route path="/map" element={<MapScreen />} />
            <Route path="/post/:id" element={<PostDetail />} />
            <Route path="/reserve/:id" element={<Reserve />} />
            <Route path="/route" element={<RouteScreen />} />
            <Route path="/pickups" element={<Pickups />} />
            <Route path="/pickup/:id/complete" element={<CompletePickup />} />
            <Route path="/picked-up/:id" element={<PickedUp />} />
            <Route path="/dropoff" element={<DropOff />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </StoreProvider>
    </I18nProvider>
  )
}
