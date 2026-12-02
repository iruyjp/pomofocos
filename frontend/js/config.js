var CONFIG = { apiUrl: "https://pomofocos-api.onrender.com/api", googleClientId: "" };
async function apiPomo(path, method = "GET", body, token = sessionStorage.getItem("pomoToken")) {
 const response = await fetch(CONFIG.apiUrl + path, {method, headers: {"Content-Type":"application/json", ...(token ? {Authorization:"Bearer "+token} : {})}, ...(body === undefined ? {} : {body:JSON.stringify(body)})});
 const data = response.status === 204 ? null : await response.json().catch(()=>null);
 if (!response.ok) throw new Error(data?.error || data?.message || "Erro HTTP "+response.status);
 return data;
}
