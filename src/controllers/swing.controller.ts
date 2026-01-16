import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SwingDetectionService } from '../services/swing-detection.service';
import { CandleRepository } from '../repositories/candle.repository';

@ApiTags('swings')
@Controller('swings')
export class SwingController {
  constructor(
    private readonly swingDetectionService: SwingDetectionService,
    private readonly candleRepository: CandleRepository,
  ) {}

  @Get()
  async getSwingPoints(@Query('limit') limit?: string) {
    const candles = await this.candleRepository.getLatestCandles(
      limit ? parseInt(limit, 10) : 500,
    );
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    // console.log('Swing points:', swingPoints);

    return {
      success: true,
      data: swingPoints,
      count: swingPoints.length,
    };
  }

  @Get('recent')
  async getRecentSwingPoints(@Query('count') count?: string) {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const recent = this.swingDetectionService.getRecentSwingPoints(
      swingPoints,
      count ? parseInt(count, 10) : 10,
    );

    return {
      success: true,
      data: recent,
      count: recent.length,
    };
  }

  @Get('last-high')
  async getLastSwingHigh() {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const lastHigh = this.swingDetectionService.getLastSwingHigh(swingPoints);

    return {
      success: true,
      data: lastHigh,
    };
  }

  @Get('last-low')
  async getLastSwingLow() {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const lastLow = this.swingDetectionService.getLastSwingLow(swingPoints);

    return {
      success: true,
      data: lastLow,
    };
  }

  @Get('price-position')
  async getPricePosition(@Query('price') price: string) {
    if (!price) {
      return {
        success: false,
        error: 'Price parameter is required',
      };
    }

    const currentPrice = parseFloat(price);
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);

    const lastHigh = this.swingDetectionService.getLastSwingHigh(swingPoints);
    const lastLow = this.swingDetectionService.getLastSwingLow(swingPoints);
    const distanceToNearest =
      this.swingDetectionService.getDistanceToNearestSwingPoint(
        currentPrice,
        swingPoints,
      );

    return {
      success: true,
      data: {
        price: currentPrice,
        aboveLastHigh: this.swingDetectionService.isPriceAboveLastSwingHigh(
          currentPrice,
          swingPoints,
        ),
        belowLastLow: this.swingDetectionService.isPriceBelowLastSwingLow(
          currentPrice,
          swingPoints,
        ),
        lastSwingHigh: lastHigh,
        lastSwingLow: lastLow,
        distanceToNearestSwingPoint: distanceToNearest,
      },
    };
  }

  @Get('range')
  async getSwingPointsInRange(
    @Query('minPrice') minPrice: string,
    @Query('maxPrice') maxPrice: string,
  ) {
    if (!minPrice || !maxPrice) {
      return {
        success: false,
        error: 'Both minPrice and maxPrice parameters are required',
      };
    }

    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const inRange = this.swingDetectionService.getSwingPointsInPriceRange(
      swingPoints,
      parseFloat(minPrice),
      parseFloat(maxPrice),
    );

    return {
      success: true,
      data: inRange,
      count: inRange.length,
    };
  }
}
