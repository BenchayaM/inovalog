"use client"

import { useTranslation } from "@/lib/TranslationProvider"

export default function TermsPage() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow-lg rounded-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">{t("terms_of_service")}</h1>

          <div className="prose max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">1. {t("acceptance_of_terms")}</h2>
              <p className="text-gray-700 mb-4">{t("terms_acceptance_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">2. {t("use_of_service")}</h2>
              <p className="text-gray-700 mb-4">{t("service_use_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">3. {t("user_responsibilities")}</h2>
              <p className="text-gray-700 mb-4">{t("user_responsibilities_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">4. {t("privacy_policy")}</h2>
              <p className="text-gray-700 mb-4">{t("privacy_policy_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">5. {t("limitation_of_liability")}</h2>
              <p className="text-gray-700 mb-4">{t("liability_limitation_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">6. {t("contact_information")}</h2>
              <p className="text-gray-700 mb-4">{t("contact_info_text")}</p>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p>
                  <strong>Email:</strong> legal@inova-log.com
                </p>
                <p>
                  <strong>Telefone:</strong> +55 (11) 9999-9999
                </p>
                <p>
                  <strong>Endereço:</strong> São Paulo, SP, Brasil
                </p>
              </div>
            </section>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              {t("last_updated")}: {new Date().toLocaleDateString("pt-BR")}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
