
'use client';

import React, { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { InventoryDashboard } from '@/components/inventory/InventoryDashboard';

export default function InventoryPage() {
  return (
    <AppLayout>
      <InventoryDashboard />
    </AppLayout>
  );
}
