import { redirect } from "next/navigation"

export default function AdminHomePage() {
  // Redirecionar para o dashboard do administrador
  redirect("/admin/dashboard")
}
