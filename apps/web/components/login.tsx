"use client"
import { useState } from "react";

export function LoginForm(){
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const [success, setSuccess] = useState(false);

    async function onSubmit(event: React.SubmitEvent<HTMLFormElement>){
        event.preventDefault();

        const form = event.currentTarget;
        const formData = new FormData(form);
        
        const email = formData.get("email");
        const password = formData.get("password");

        try{
            setPending(true)
            setSuccess(false)
            setError(null)

            const response = await fetch("/api/user", {
                body: JSON.stringify({
                    email: event.target.email.value, 
                    password
                })
            });
        } catch (error) {
            setPending(false)
            setSuccess(false)
            setError("There was an error")
        }
    }
    return(<form id="loginForm" onSubmit={onSubmit}>
        <strong>ClickJournal</strong>
        <br></br>
        <div className="mt-4 flex flex-col gap-1.5">
            <label htmlFor="email">Email</label>
            <input type="email" id="email" name="email" required 
            className="rounded-md border border-gray-400 px-2 py-2 focus:outline-2 focus:outline-offset-1 focus:outline-blue-500"></input>
        
            <label htmlFor="password">Password</label>
            <input type="password" id="password" name="password" required 
            className="rounded-md border border-gray-400 px-2 py-2 focus:outline-2 focus:outline-offset-1 focus:outline-blue-500"></input>
        </div>
            <button type="submit"
            className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50">Login</button>
    </form>
)}