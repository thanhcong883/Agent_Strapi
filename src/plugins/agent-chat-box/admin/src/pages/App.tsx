import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { NotificationProvider } from '../contexts/NotificationContext';
import HomePage from './HomePage';

const App = () => {
  return (
    <NotificationProvider>
      
      <Routes>
        <Route index element={<HomePage />} />
      </Routes>
    </NotificationProvider>
  );
};

export { App };