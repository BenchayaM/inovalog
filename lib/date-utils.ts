/**
 * Utilitários para formatação de datas baseados no idioma atual
 */

export const formatDate = (dateString: string | Date, language: string = 'pt-BR'): string => {
  if (!dateString) return '-'
  
  const date = new Date(dateString)
  
  if (isNaN(date.getTime())) return '-'
  
  const locale = language === 'en-US' ? 'en-US' : 'pt-BR'
  
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

export const formatDateTime = (dateString: string | Date, language: string = 'pt-BR'): string => {
  if (!dateString) return '-'
  
  const date = new Date(dateString)
  
  if (isNaN(date.getTime())) return '-'
  
  const locale = language === 'en-US' ? 'en-US' : 'pt-BR'
  
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const formatTime = (dateString: string | Date, language: string = 'pt-BR'): string => {
  if (!dateString) return '-'
  
  const date = new Date(dateString)
  
  if (isNaN(date.getTime())) return '-'
  
  const locale = language === 'en-US' ? 'en-US' : 'pt-BR'
  
  return date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const formatDateForInput = (dateString: string | Date): string => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  
  if (isNaN(date.getTime())) return ''
  
  return date.toISOString().split('T')[0]
}

export const getDateLocale = (language: string = 'pt-BR'): string => {
  return language === 'en-US' ? 'en-US' : 'pt-BR'
}

export const getCalendarLocale = (language: string = 'pt-BR') => {
  return language === 'en-US' ? 'en' : 'pt-BR'
}
