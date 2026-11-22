/**
 * @jest-environment node
 */
import { describe, expect, it } from "@jest/globals"
import { nextStatus } from "@/components/shipments/update-status-dialog"

describe("nextStatus", () => {
  it("UT-D58 moves a shipment to the next status, and the last step is delivered", () => {
    expect(nextStatus.confirmed).toBe("picked_up")
    expect(nextStatus.picked_up).toBe("in_transit")
    expect(nextStatus.in_transit).toBe("delivered")
    expect("delivered" in nextStatus).toBe(false)
  })
})
