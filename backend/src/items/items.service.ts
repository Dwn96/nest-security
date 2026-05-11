import { Injectable, NotFoundException } from '@nestjs/common';

export interface Item {
  id: string;
  name: string;
  description: string;
}

@Injectable()
export class ItemsService {
  private items: Item[] = [
    { id: '1', name: 'Premium Widget', description: 'A high-quality widget for your dashboard.' },
    { id: '2', name: 'Analytics Pro', description: 'Advanced analytics tool.' },
  ];

  findAll(): Item[] {
    return this.items;
  }

  findOne(id: string): Item {
    const item = this.items.find(i => i.id === id);
    if (!item) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }
    return item;
  }

  create(item: Omit<Item, 'id'>): Item {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      ...item,
    };
    this.items.push(newItem);
    return newItem;
  }

  update(id: string, updateData: Partial<Item>): Item {
    const itemIndex = this.items.findIndex(i => i.id === id);
    if (itemIndex === -1) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }
    this.items[itemIndex] = { ...this.items[itemIndex], ...updateData };
    return this.items[itemIndex];
  }

  remove(id: string): void {
    const itemIndex = this.items.findIndex(i => i.id === id);
    if (itemIndex === -1) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }
    this.items.splice(itemIndex, 1);
  }
}
