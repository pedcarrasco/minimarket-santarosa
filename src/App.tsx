import React, { useState, useEffect } from 'react';
import { NavigationTab, Product } from './types';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { NotificationProvider } from './context/NotificationContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { DashboardView } from './components/dashboard/DashboardView';
import { PosView } from './components/pos/PosView';
import { InventoryView } from './components/inventory/InventoryView';
import { ProductsView } from './components/products/ProductsView';
import { SalesHistoryView } from './components/sales/SalesHistoryView';
import { ReportsView } from './components/reports/ReportsView';
import { CategoriesView } from './components/categories/CategoriesView';
import { UsersView } from './components/users/UsersView';
import { BackupView } from './components/backup/BackupView';
import { ProductFormModal } from './components/products/ProductFormModal';
import { api } from './services/api';

const AppContent: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<NavigationTab>('pos');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Global edit product modal triggered from Inventory view
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  // Handle inventory edit product shortcut
  const handleEditProductFromInventory = (product: Product) => {
    setEditingProduct(product);
    setIsProductModalOpen(true);
  };

  // Render view corresponding to activeTab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={(tab) => setActiveTab(tab)} />;
      case 'pos':
        return <PosView />;
      case 'inventory':
        return <InventoryView onEditProduct={handleEditProductFromInventory} />;
      case 'products':
        return <ProductsView />;
      case 'sales':
        return <SalesHistoryView />;
      case 'reports':
        return <ReportsView />;
      case 'categories':
        return <CategoriesView />;
      case 'users':
        return <UsersView />;
      case 'backup':
        return <BackupView />;
      default:
        return <PosView onNavigate={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-100/70 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans select-none">
      {/* Sidebar for navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Global App Header */}
        <Header
          activeTab={activeTab}
          onNavigate={(tab) => setActiveTab(tab)}
          onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          onOpenPos={() => setActiveTab('pos')}
        />

        {/* View Body */}
        <main className="flex-1 overflow-hidden">
          {renderTabContent()}
        </main>
      </div>

      {/* Modal for editing product from inventory */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => setIsProductModalOpen(false)}
        onSuccess={() => {
          // Re-fetch categories
          api.getCategories().then(setCategories).catch(() => {});
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <NotificationProvider>
      <SettingsProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </SettingsProvider>
    </NotificationProvider>
  );
}
