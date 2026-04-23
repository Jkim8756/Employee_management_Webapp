import { useState, useEffect, useCallback, useRef } from "react";
import {
  getEmployees,
  getDepartments,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "./api.js";
import SearchBar from "./components/SearchBar.jsx";
import EmployeeTable from "./components/EmployeeTable.jsx";
import Pagination from "./components/Pagination.jsx";
import EmployeeModal from "./components/EmployeeModal.jsx";

const DEBOUNCE_MS = 300;

export default function App() {
  // ── Filter / pagination state ─────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ── Data state ────────────────────────────────────────────────────────────
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null); // null = add mode
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // ── Debounce search input ─────────────────────────────────────────────────
  const debounceTimer = useRef(null);
  function handleSearchChange(value) {
    setSearch(value);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1); // reset to first page on new search
    }, DEBOUNCE_MS);
  }

  // ── Filter change helpers ─────────────────────────────────────────────────
  function handleDepartmentChange(value) {
    setDepartment(value);
    setPage(1);
  }

  function handleStatusChange(value) {
    setStatus(value);
    setPage(1);
  }

  function handlePageSizeChange(size) {
    setPageSize(size);
    setPage(1);
  }

  // ── Fetch employees ───────────────────────────────────────────────────────
  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getEmployees({
        search: debouncedSearch,
        department,
        status,
        page,
        page_size: pageSize,
      });
      setEmployees(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError("Failed to load employees. Please try again.");
      setEmployees([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, status, page, pageSize]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // ── Fetch departments once ────────────────────────────────────────────────
  useEffect(() => {
    getDepartments()
      .then((data) => setDepartments(Array.isArray(data) ? data : []))
      .catch(() => setDepartments([]));
  }, []);

  // ── Add / Edit modal ──────────────────────────────────────────────────────
  function openAddModal() {
    setEditingEmployee(null);
    setSaveError(null);
    setModalOpen(true);
  }

  function openEditModal(emp) {
    setEditingEmployee(emp);
    setSaveError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingEmployee(null);
    setSaveError(null);
  }

  async function handleSave(payload) {
    setSaving(true);
    setSaveError(null);
    try {
      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, payload);
      } else {
        await createEmployee(payload);
      }
      closeModal();
      fetchEmployees();
    } catch (err) {
      setSaveError(err.message || "Failed to save employee. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete(emp) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${emp.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await deleteEmployee(emp.id);
      // If we deleted the last item on a page > 1, go back one page
      if (employees.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchEmployees();
      }
    } catch (err) {
      alert("Failed to delete employee. Please try again.");
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">
            Employee Management
          </h1>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          {/* Controls row */}
          <SearchBar
            search={search}
            onSearchChange={handleSearchChange}
            department={department}
            onDepartmentChange={handleDepartmentChange}
            status={status}
            onStatusChange={handleStatusChange}
            departments={departments}
            onAdd={openAddModal}
          />

          {/* Employee table */}
          <EmployeeTable
            employees={employees}
            loading={loading}
            error={error}
            onEdit={openEditModal}
            onDelete={handleDelete}
          />

          {/* Pagination */}
          {!loading && !error && total > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </div>
      </main>

      {/* Add / Edit modal */}
      {modalOpen && (
        <EmployeeModal
          employee={editingEmployee}
          departments={departments}
          onSave={handleSave}
          onClose={closeModal}
          saving={saving}
          saveError={saveError}
        />
      )}
    </div>
  );
}
