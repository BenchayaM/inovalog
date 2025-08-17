"use client"

import { useTranslation } from "@/lib/TranslationProvider"

export default function PrivacyPage() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow-lg rounded-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">{t("privacy_policy")}</h1>

          <div className="prose max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">1. {t("information_collection")}</h2>
              <p className="text-gray-700 mb-4">{t("information_collection_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">2. {t("data_usage")}</h2>
              <p className="text-gray-700 mb-4">{t("data_usage_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">3. {t("data_protection")}</h2>
              <p className="text-gray-700 mb-4">{t("data_protection_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">4. {t("cookies_policy")}</h2>
              <p className="text-gray-700 mb-4">{t("cookies_policy_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">5. {t("third_party_services")}</h2>
              <p className="text-gray-700 mb-4">{t("third_party_services_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">6. {t("user_rights")}</h2>
              <p className="text-gray-700 mb-4">{t("user_rights_text")}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">7. {t("contact_information")}</h2>
              <p className="text-gray-700 mb-4">{t("privacy_contact_text")}</p>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p>
                  <strong>Email:</strong> privacy@inova-log.com
                </p>
                <p>
                  <strong>DPO:</strong> dpo@inova-log.com
                </p>
                <p>
                  <strong>Telefone:</strong> +55 (11) 9999-9999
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
