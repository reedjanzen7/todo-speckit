import apiClient from "./services.js";

const userServices = {
  getUser(userId) {
    return apiClient.get(`users/${userId}`);
  },

  updateUser(userId, user) {
    return apiClient.put(`users/${userId}`, user);
  },
};

export default userServices;
