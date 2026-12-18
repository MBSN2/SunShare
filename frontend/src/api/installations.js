import apiClient from './client';

export const installationsApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/installations', { params });
    return data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/installations/${id}`);
    return data;
  },
  async create(payload, billFile = null) {
    if (billFile) {
      const formData = new FormData();
      formData.append('type', payload.type);
      if (payload.capacityKw != null) {
        formData.append('capacityKw', String(payload.capacityKw));
      }
      if (payload.commissionedOn) {
        formData.append('commissionedOn', payload.commissionedOn);
      }
      formData.append('area', payload.area);
      if (payload.serviceConnectionNumber) {
        formData.append('serviceConnectionNumber', payload.serviceConnectionNumber);
      }
      if (payload.meterNumber) {
        formData.append('meterNumber', payload.meterNumber);
      }
      formData.append('bill', billFile);
      const { data } = await apiClient.post('/installations', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    const { data } = await apiClient.post('/installations', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/installations/${id}`, payload);
    return data;
  },
  async remove(id) {
    await apiClient.delete(`/installations/${id}`);
  },
  async uploadBill(installationId, billFile) {
    const formData = new FormData();
    formData.append('bill', billFile);
    const { data } = await apiClient.post(`/installations/${installationId}/bill`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async getActiveBill(installationId) {
    const { data } = await apiClient.get(`/installations/${installationId}/bill`);
    return data;
  },
  async listBills(installationId) {
    const { data } = await apiClient.get(`/installations/${installationId}/bills`);
    return data;
  },
  async fetchBillBlob(installationId, billId = null) {
    const url = billId != null
      ? `/installations/${installationId}/bills/${billId}/file`
      : `/installations/${installationId}/bill/file`;
    const response = await apiClient.get(url, { responseType: 'blob' });
    return {
      blobUrl: URL.createObjectURL(response.data),
      contentType: response.headers['content-type'] || response.data.type || '',
    };
  },
};
