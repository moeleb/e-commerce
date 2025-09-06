import { create } from "zustand";
import axios from "../lib/axios";
import {toast}  from "react-hot-toast"

export const useUserStore = create((set,get) =>({
    user: null,
    loading : false,
    checkingAuth : true,

    signup : async ({name,email,password,confirmPassword}) => {
        set({loading : true})
        if(password !==confirmPassword){
            return toast.error ("Password do not match")
        }
        try {
            const res = await axios.post("/auth/signup", {
                name,
                email,
                password
            });
            set({user : res.data, loading : false})
            toast.success("Account Created Successfully")

        }
        catch(error){
            set({loading : false})
            toast.error(error.response.data.message || "An Error Occured");
        }
    },

    login : async ({email,password}) => {
        set({loading : true})
    
        try {
            const res = await axios.post("/auth/login", {
                email,
                password
            });
            // console.log("user is", res.data);
            
            set({user : res.data, loading : false})
            toast.success("Logged In")

        }
        catch(error){
            set({loading : false})
            toast.error(error.response.data.message || "An Error Occured");
        }
    },

    checkAuth : async () => {
        set({checkingAuth :true})
        try{
            const res = await axios.get("/auth/profile")
            console.log(res)
            console.log(res.data)
            set({user: res.data , checkingAuth :false})

        }
        catch(error){
            set({checkingAuth  : false, user : null})
            toast.error(error.response.data.message || "An Error Occured");
        }    
    },

    logout : async () => {
        set({user : null})
        try{
            await axios.post(`/auth/logout`)
            set({user:null})
        }
        catch(error){
            toast.error(error.response.data.message || "An Error Occured");
        }
    },

    /// axios interceptors for refreshing Tokes

	refreshToken: async () => {
		// Prevent multiple simultaneous refresh attempts
		if (get().checkingAuth) return;

		set({ checkingAuth: true });
		try {
			const response = await axios.post("/auth/refresh-token");
			set({ checkingAuth: false });
			return response.data;
		} catch (error) {
			set({ user: null, checkingAuth: false });
			throw error;
		}
	},



}))
// Axios interceptor for token refresh
let refreshPromise = null;

axios.interceptors.response.use(
	(response) => response,
	async (error) => {
		const originalRequest = error.config;
		if (error.response?.status === 401 && !originalRequest._retry) {
			originalRequest._retry = true;

			try {
				// If a refresh is already in progress, wait for it to complete
				if (refreshPromise) {
					await refreshPromise;
					return axios(originalRequest);
				}

				// Start a new refresh process
				refreshPromise = useUserStore.getState().refreshToken();
				await refreshPromise;
				refreshPromise = null;

				return axios(originalRequest);
			} catch (refreshError) {
				// If refresh fails, redirect to login or handle as needed
				useUserStore.getState().logout();
				return Promise.reject(refreshError);
			}
		}
		return Promise.reject(error);
	}
);