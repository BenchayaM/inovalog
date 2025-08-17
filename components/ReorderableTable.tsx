"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowUp, ArrowDown, GripVertical } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useTranslation } from "@/lib/TranslationProvider"

interface ReorderableTableProps {
  items: any[]
  onReorder: (newItems: any[]) => void
  orderId: string
  columns: {
    key: string
    label: string
    render?: (item: any, index: number) => React.ReactNode
    conditional?: boolean
  }[]
  showCheckbox?: boolean
  selectedItemIds?: number[]
  onItemSelectionChange?: (itemId: number, checked: boolean) => void
}

export default function ReorderableTable({ 
  items, 
  onReorder, 
  orderId, 
  columns, 
  showCheckbox = false,
  selectedItemIds = [],
  onItemSelectionChange
}: ReorderableTableProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [isReordering, setIsReordering] = useState(false)
  const { toast } = useToast()
  const { t } = useTranslation()

  const moveItem = (fromIndex: number, toIndex: number) => {
    const newItems = [...items]
    const [movedItem] = newItems.splice(fromIndex, 1)
    newItems.splice(toIndex, 0, movedItem)
    return newItems
  }

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      const newItems = moveItem(index, index - 1)
      onReorder(newItems)
    }
  }

  const handleMoveDown = (index: number) => {
    if (index < items.length - 1) {
      const newItems = moveItem(index, index + 1)
      onReorder(newItems)
    }
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex !== null && draggedIndex !== index) {
      const newItems = moveItem(draggedIndex, index)
      onReorder(newItems)
    }
    setDraggedIndex(null)
  }

  const saveOrder = async () => {
    setIsReordering(true)
    try {
      const response = await fetch(`/api/orders/${orderId}/reorder-items`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemIds: items.map(item => item.id)
        })
      })

      if (response.ok) {
        toast({
          title: t("success"),
          description: t("itemOrderUpdatedSuccessfully"),
        })
      } else {
        throw new Error("Falha ao atualizar ordem")
      }
    } catch (error) {
              toast({
          title: t("error"),
          description: t("failedToUpdateItemOrder"),
          variant: "destructive",
        })
    } finally {
      setIsReordering(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <h3 className="text-lg font-semibold">{t("orderItems")}</h3>
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">{t("order")}</TableHead>
            {showCheckbox && (
              <TableHead className="w-12">{t("include")}</TableHead>
            )}
            {columns.map((column) => (
              <TableHead key={column.key}>{column.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => (
            <TableRow 
              key={item.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              className={draggedIndex === index ? "opacity-50" : ""}
            >
              <TableCell>
                <div className="flex items-center gap-1">
                  <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                  <span className="text-sm font-medium">{index + 1}</span>
                </div>
              </TableCell>
              {showCheckbox && (
                <TableCell>
                  <Checkbox
                    checked={selectedItemIds.includes(item.id)}
                    onCheckedChange={(checked) => {
                      onItemSelectionChange?.(item.id, checked as boolean)
                    }}
                  />
                </TableCell>
              )}
              {columns.map((column) => (
                <TableCell key={column.key}>
                  {column.render ? column.render(item, index) : item[column.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
} 