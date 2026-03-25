import React from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { NotificationProvider } from '../contexts/NotificationContext';
import HomePage from './HomePage';

const App = () => {
  return (
    <NotificationProvider>
      <Routes>
        <Route index element={<Navigate to="chat" replace />} />
        <Route path="chat" element={<HomePage initialView="chat" />} />
        <Route path="statistics" element={<HomePage initialView="stats" />} />
      </Routes>
    </NotificationProvider>
  );
};

export { App };