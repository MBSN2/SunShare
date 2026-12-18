import apiClient from './client';

export const readingsApi = {
  async submit(installationId, payload, imageFile, billFile = null) {
    const formData = new FormData();
    formData.append('periodStart', payload.periodStart);
    formData.append('periodEnd', payload.periodEnd);
    formData.append('generationKwh', String(payload.generationKwh));
    formData.append('consumptionKwh', String(payload.consumptionKwh));
    if (payload.supersedesReadingId != null) {
      formData.append('supersedesReadingId', String(payload.supersedesReadingId));
    }
    if (payload.correctionReason) {
      formData.append('correctionReason', payload.correctionReason);
    }
    if (imageFile) {
      formData.append('image', imageFile);
    }
    if (billFile) {
      formData.append('bill', billFile);
    }
    const { data } = await apiClient.post(`/installations/${installationId}/readings`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async importCsv(installationId, file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post(`/installations/${installationId}/readings/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async listByInstallation(installationId) {
    const { data } = await apiClient.get(`/installations/${installationId}/readings`);
    return data;
  },
  async list(params = {}) {
    const { data } = await apiClient.get('/readings', { params });
    return data;
  },
  async listPending() {
    const { data } = await apiClient.get('/readings/pending');
    return data;
  },
  async fetchImageBlobUrl(readingId) {
    const { data } = await apiClient.get(`/readings/${readingId}/image`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(data);
  },
  async review(readingId, payload) {
    const { data } = await apiClient.patch(`/readings/${readingId}/review`, payload);
    return data;
  },
};
