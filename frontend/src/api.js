const BASE_URL = "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed with status ${res.status}`);
  }

  // 204 No Content — return null
  if (res.status === 204) return null;

  return res.json();
}

/**
 * Fetch a paginated, filtered list of employees.
 * @param {{ search?: string, department?: string, status?: string, page?: number, page_size?: number }} params
 */
export async function getEmployees(params = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.department) query.set("department", params.department);
  if (params.status) query.set("status", params.status);
  if (params.page != null) query.set("page", params.page);
  if (params.page_size != null) query.set("page_size", params.page_size);

  return request(`/employees?${query.toString()}`);
}

/** Fetch a single employee by id. */
export async function getEmployee(id) {
  return request(`/employees/${id}`);
}

/** Create a new employee. */
export async function createEmployee(data) {
  return request("/employees", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** Replace an employee record entirely. */
export async function updateEmployee(id, data) {
  return request(`/employees/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

/** Delete an employee by id. */
export async function deleteEmployee(id) {
  return request(`/employees/${id}`, { method: "DELETE" });
}

/** Fetch all department names. */
export async function getDepartments() {
  return request("/departments");
}
