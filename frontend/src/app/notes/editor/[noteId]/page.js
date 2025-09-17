"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Circle, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthProvider';
import withAuth from '@/hoc/withAuth';
import { formatDate } from '@/lib/utils';


const CategorySelector = ({ categories, categoryId, onCategoryChange, onCategoryCreate }) => {
    const [isOpen, setIsOpen] = useState(false)
    const handleCreateCategory = () => {
        setIsOpen(false)
        onCategoryCreate()
    }
    return (
        <>
            <Select value={categoryId} onValueChange={onCategoryChange} open={isOpen} onOpenChange={setIsOpen}>
                <SelectTrigger className="w-[240px] h-10 rounded-md border border-[#957139]">
                    <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                    {categories.map(category => (
                        <SelectItem key={category.id} value={category.id}>
                            <div className="flex items-center">
                                <Circle className="w-4 h-4 mr-2" fill={category.color} strokeWidth={0} />
                                {category.name}
                            </div>
                        </SelectItem>
                    ))}
                    <div key="create-new-category" onClick={handleCreateCategory} className="cursor-pointer border-t border-black-200 pt-2 hover:bg-gray-50">
                        <div className="flex items-center pl-2">
                            + Create New Category
                        </div>
                    </div>
                </SelectContent>
            </Select>
        </>
    )
}

const CloseButton = () => {
    const router = useRouter()
    return (
        <X
            className="w-10 h-10 mr-2 cursor-pointer"
            color="#957139"
            onClick={() => router.push('/notes')}
            strokeWidth={1}
        />
    )
}

const Header = ({ categories, categoryId, onCategoryChange, onCategoryCreate }) => (
    <header className="flex justify-between items-center mb-4">
        <CategorySelector categories={categories} categoryId={categoryId} onCategoryChange={onCategoryChange} onCategoryCreate={onCategoryCreate} />
        <CloseButton />
    </header>
)

const NoteCard = ({ color, title, content, onTitleChange, onContentChange, lastEdited, isSaving }) => (
    <Card className="rounded-xl shadow-md border-2 h-full"
        style={{ borderColor: color, backgroundColor: `${color}80` }}>
        <CardContent className="px-6 md:px-8 lg:px-12 py-3 md:py-4 lg:py-6 h-full flex flex-col">
            <div className="flex justify-end">
                <Label className="text-xs">
                    Last Edited: {lastEdited}
                </Label>
            </div>
            <Input
                className="text-2xl md:text-3xl font-bold mb-4 font-serif bg-transparent border-none shadow-none"
                placeholder="Note Title"
                value={title}
                onChange={onTitleChange}
            />
            <Textarea
                className="text-base md:text-lg bg-transparent border-none resize-none shadow-none flex-grow"
                placeholder="Pour your heart out..."
                value={content}
                onChange={onContentChange}
            />
        </CardContent>
    </Card>
)

const NewCategoryModal = ({ onCategoryCreate, onClose }) => {
    const colors = ['#0000FF', '#008000', '#000000', '#FFA500', '#FF0000', '#800080'];
    const [name, setName] = useState("")
    const [color, setColor] = useState(colors[0])
    const { toast } = useToast()

    const handleCategoryCreate = () => {
        if (!name) {
            toast({ title: "Please enter a name for the category", variant: "destructive" })
            return
        }
        if (!color) {
            toast({ title: "Please select a color for the category", variant: "destructive" })
            return
        }
        onCategoryCreate(name, color)
    }

    return (
        <div className="bg-white border rounded-md p-2 absolute left-[50%] top-[50%] w-[400px] p-4">
            <div className="flex justify-between">
                <h2 className="text-lg font-bold"> Create New Category </h2>
                <X className="w-4 h-4 cursor-pointer" onClick={onClose} />
            </div>
            <div className="flex flex-col mt-4">
                <Input placeholder="Enter name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex justify-between p-2 mt-4 border rounded-md">
                {colors.map(colorItem => (
                    <Circle
                        key={colorItem}
                        onClick={() => setColor(colorItem)}
                        className="flex w-4 h-4 cursor-pointer"
                        fill={colorItem}
                        strokeWidth={colorItem === color ? 3 : 0}
                    />
                ))}
            </div>
            <div className="flex justify-end mt-4">
                <Button className="bg-[#957139] text-white" onClick={handleCategoryCreate}> Create Category </Button>
            </div>
        </div>
    )
}

const NoteEditorPage = () => {

    // common
    const { toast } = useToast()
    const { getToken } = useAuth()

    // note
    const [categoryId, setCategoryId] = useState("random")
    const [title, setTitle] = useState("")
    const [content, setContent] = useState("")
    const [lastEdited, setLastEdited] = useState(null)
    const [version, setVersion] = useState(null)
    const [isSaving, setIsSaving] = useState(false)
    const [displayNewCategoryModal, setDisplayNewCategoryModal] = useState(false)
    const params = useParams()
    const noteId = params.noteId

    const handleCategoryIdChange = (newCategoryId) => {
        setCategoryId(newCategoryId)
    }
    const handleTitleChange = (e) => {
        setTitle(e.target.value)
    }
    const handleContentChange = (e) => {
        setContent(e.target.value)
    }

    const handleDisplayCategoryCreate = () => {
        setDisplayNewCategoryModal(true)
    }

    const handleCategoryCreate = async (name, color) => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/categories/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${getToken()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: name,
                    color: color,
                }),
            })
            if (!response.ok) {
                throw new Error('Failed to create category')
            }
            const newCategory = await response.json()
            if (newCategory) {
                setDisplayNewCategoryModal(false)
                setCategories([...categories, newCategory])
                setCategoryId(newCategory.id)
            }
        } catch (error) {
            console.error('Create category error:', error)
        }
    }

    useEffect(() => {
        if (!title) return
      
        const timeout = setTimeout(() => {
            setLastEdited(formatDate(new Date()))
            saveNote()
        }, 1000)
      
        // Cleanup function:
        return () => clearTimeout(timeout)
      }, [title, content, categoryId])

    const saveNote = async (retryCount = 0) => {
        setIsSaving(true)
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/notes/${noteId}/`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Token ${getToken()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    content,
                    category_id: categoryId,
                    updated_at: version
                }),
            })
            if (response.status === 409) {
                toast({ title: "Conflict detected. Please reload the note.", variant: "destructive" })
                return
            }
            if (!response.ok) {
                throw new Error('Failed to save note')
            }
            const data = await response.json()
            setVersion(data.updated_at)
        } catch (error) {
            if (retryCount < 3 && error.message === 'Failed to save note') {
                setTimeout(() => {
                    saveNote(retryCount + 1)
                }, 1000)
            } else {
                toast({ title: "Error saving note. Please try again.", variant: "destructive" })
                console.error('Save note error:', error)
            }
        } finally {
            setIsSaving(false)
        }
    }

    useEffect(() => {
        const fetchNote = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/notes/${noteId}/`, {
                    headers: {
                        'Authorization': `Token ${getToken()}`,
                        'Content-Type': 'application/json',
                    },
                })
                if (!response.ok) {
                    throw new Error('Failed to fetch note data')
                }
                const data = await response.json()
                setCategoryId(data.category.id)
                setTitle(data.title)
                setContent(data.content)
                setVersion(data.updated_at)
                setLastEdited(formatDate(data.updated_at))
            } catch (error) {
                toast({ title: "Error fetching note data.", variant: "destructive" })
                console.error('Fetch note error:', error)
            }
        }
        if (noteId) {
            fetchNote()
        }
    }, [noteId])

    // categories
    const [categories, setCategories] = useState([])
    const [isLoadingCategories, setIsLoadingCategories] = useState(true)

    useEffect(() => {
        const fetchCategories = async () => {
        setIsLoadingCategories(true) // start loading state
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/categories/`, {
                    headers: {
                        'Authorization': `Token ${getToken()}`,
                        'Content-Type': 'application/json',
                    },
                })
                if (!response.ok) {
                    throw new Error('Network response was not ok')
                }
                const data = await response.json()
                setCategories(data) // set fetched categories
            } catch (error) {
                toast({ title: "Failed to load categories. Please try again later.", variant: "destructive" })
                console.log('Error fetching categories:', error)
                setCategories([]) // set empty categories on error
            } finally {
                setIsLoadingCategories(false) // end loading state
            }
        }
        fetchCategories()
    }, [toast])

    const currentCategoryColor = useMemo(() => {
        const category = categories.find(cat => cat.id === categoryId)
        return category ? category.color : 'gray'
    }, [categoryId, categories])

    // render
    return (
        <div className="bg-[#faf1e3] h-screen flex flex-col">
            <div className="px-4 md:px-8 lg:px-12 pt-4 md:pt-8 lg:pt-12">
                <Header categories={categories} categoryId={categoryId} onCategoryChange={handleCategoryIdChange} onCategoryCreate={handleDisplayCategoryCreate} />
            </div>
            <div className="px-4 md:px-8 lg:px-12 pb-4 md:pb-8 lg:pb-12 flex-1">
                <NoteCard
                    color={currentCategoryColor}
                    title={title}
                    content={content}
                    onTitleChange={handleTitleChange}
                    onContentChange={handleContentChange}
                    lastEdited={lastEdited}
                    isSaving={isSaving}
                />
            </div>
            <div>
                {displayNewCategoryModal && <NewCategoryModal onCategoryCreate={handleCategoryCreate} onClose={() => setDisplayNewCategoryModal(false)}/>}
            </div>
        </div>
    )
}

export default withAuth(NoteEditorPage)
