import { Router } from 'express'
import requireAuth from '../../shared/middleware/requireAuth.js'
import requireMaintainer from '../middleware/requireMaintainer.js'
import requireDriver from '../middleware/requireDriver.js'
import requireVehicle from '../middleware/requireVehicle.js'
import { maintainerLogin, registerVehicle, updateVehicleStatus } from '../controllers/maintainer.js'
import { driverLogin, driverLogout, getInventory, updateInventoryItem } from '../controllers/driver.js'

const router = Router()

const requireMaintainerOrDriver = (req, res, next) => {
    if (['admin', 'maintainer', 'driver'].includes(req.user.role)) return next()
    return res.status(403).json({ error: 'Permission denied' })
}

router.post('/maintainer_login', maintainerLogin)
router.post('/driver_login', requireVehicle, driverLogin)
router.post('/driver_logout', requireVehicle, requireAuth, requireDriver, driverLogout)

router.use(requireAuth)

router.post('/register_vehicle', requireMaintainer, registerVehicle)
router.patch('/:vin/status', requireMaintainer, updateVehicleStatus)
router.get('/:vin/inventory', requireMaintainerOrDriver, getInventory)
router.patch('/:vin/inventory/:itemName', requireMaintainerOrDriver, updateInventoryItem)

export default router
