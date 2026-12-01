import apiClient from "./services.js";

const authServices = {
  registerUser(user) {
    return apiClient.post("register", user);
  },

  loginUser(credentials) {
    return apiClient.post("login", credentials);
  },

  logoutUser() {
    return apiClient.post("logout");
  },
};

export default authServices;
