const FlashSale = require('../models/flashSale.model');

class FlashSaleService {
    async createFlashSale(data) {
        await Promise.all(
            data.map(async (item) => {
                await FlashSale.create(item);
            }),
        );
        return data;
    }

    async getAllFlashSale() {
        const flashSales = await FlashSale.find().populate('productId');
        return flashSales;
    }

    async getFlashSaleByDate() {
        const today = new Date();
        const flashSales = await FlashSale.find({
            startDate: { $lte: today },
            endDate: { $gte: today },
        }).populate('productId');
        return flashSales;
    }

    async deleteFlashSale(id) {
        const flashSale = await FlashSale.findByIdAndDelete(id);
        return flashSale; 
  }      
}

module.exports = new FlashSaleService();
