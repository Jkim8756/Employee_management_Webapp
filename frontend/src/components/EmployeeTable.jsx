import { useState } from "react";
import { Pencil, Trash2, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";

const COLUMNS = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "department", label: "Department" },
  { key: "job_title", label: "Job Title" },
  { key: "hire_date", label: "Hire Date" },
  { key: "salary", label: "Salary" },
  { key: "status", label: "Status" },
];

function SortIcon({ column, sortKey, sortDir }) {
  if (sortKey !== column) return <ChevronsUpDown size={14} className="text-gray-400" />;
  return sortDir === "asc" ? (
    <ChevronUp size={14} className="text-blue-600" />
  ) : (
    <ChevronDown size={14} className="text-blue-600" />
  );
}

function StatusBadge({ status }) {
  const isActive = status === "active";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isActive
          ? "bg-green-100 text-green-700"
          : "bg-gray-100 text-gray-600"
      }`}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function formatSalary(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const [year, month, day] = dateStr.split("-");
  return `${month}/${day}/${year}`;
}

/**
 * Sortable employee table with edit/delete actions.
 */
export default function EmployeeTable({ employees, loading, error, onEdit, onDelete }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  // Client-side sort on current page data
  const sorted = [...employees].sort((a, b) => {
    if (!sortKey) return 0;
    const aVal = a[sortKey] ?? "";
    const bVal = b[sortKey] ?? "";

    let cmp;
    if (sortKey === "salary") {
      cmp = Number(aVal) - Number(bVal);
    } else {
      cmp = String(aVal).localeCompare(String(bVal));
    }
    return sortDir === "asc" ? cmp : -cmp;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        Loading employees...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-48 text-red-500 text-sm">
        {error}
      </div>
    );
  }

  if (employees.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400 text-sm gap-2">
        <span className="text-3xl">🗂️</span>
        <span>No employees found.</span>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            {COLUMNS.map(({ key, label }) => (
              <th
                key={key}
                onClick={() => handleSort(key)}
                className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wide text-xs cursor-pointer select-none hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-1">
                  {label}
                  <SortIcon column={key} sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>
            ))}
            <th className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wide text-xs">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {sorted.map((emp) => (
            <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                {emp.name}
              </td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                {emp.email}
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                {emp.phone || "—"}
              </td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                {emp.department}
              </td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                {emp.job_title}
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                {formatDate(emp.hire_date)}
              </td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                {formatSalary(emp.salary)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <StatusBadge status={emp.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onEdit(emp)}
                    aria-label={`Edit ${emp.name}`}
                    className="p-1.5 rounded-md text-gray-500 hover:text-blue-600 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => onDelete(emp)}
                    aria-label={`Delete ${emp.name}`}
                    className="p-1.5 rounded-md text-gray-500 hover:text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
