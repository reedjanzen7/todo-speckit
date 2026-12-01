import apiClient from "./services.js";

const listServices = {
  getLists() {
    return apiClient.get("lists");
  },

  createList(list) {
    return apiClient.post("lists", list);
  },

  updateList(listId, list) {
    return apiClient.put(`lists/${listId}`, list);
  },

  deleteList(listId) {
    return apiClient.delete(`lists/${listId}`);
  },
};

export default listServices;
